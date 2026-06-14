package expo.modules.apasbleadvertiser

import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothManager
import android.bluetooth.le.AdvertiseCallback
import android.bluetooth.le.AdvertiseData
import android.bluetooth.le.AdvertiseSettings
import android.bluetooth.le.BluetoothLeAdvertiser
import android.content.Context
import android.os.Build
import android.os.ParcelUuid
import android.util.Log
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.Promise
import org.json.JSONObject

class ApasBleAdvertiserModule : Module() {
  private var advertiser: BluetoothLeAdvertiser? = null
  private var advertiseCallback: AdvertiseCallback? = null

  private fun buildDiagnosticJson(
    success: Boolean,
    code: String,
    message: String,
    bluetoothAdapter: BluetoothAdapter?
  ): String {
    val json = JSONObject()
    json.put("success", success)
    json.put("code", code)
    json.put("message", message)
    json.put("manufacturer", Build.MANUFACTURER)
    json.put("sdk", Build.VERSION.SDK_INT)
    json.put("advertiserAvailable", bluetoothAdapter?.bluetoothLeAdvertiser != null)
    json.put("multipleAdvertisementSupported", bluetoothAdapter?.isMultipleAdvertisementSupported ?: false)
    return json.toString()
  }

  override fun definition() = ModuleDefinition {
    Name("ApasBleAdvertiser")

    AsyncFunction("startAdvertising") { uuid: String, payload: String, promise: Promise ->
      try {
        val bluetoothManager = appContext.reactContext?.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        val bluetoothAdapter = bluetoothManager?.adapter

        if (bluetoothAdapter == null || !bluetoothAdapter.isEnabled) {
          promise.resolve(buildDiagnosticJson(false, "ERR_BLUETOOTH_OFF", "Bluetooth is turned off or not supported", bluetoothAdapter))
          return@AsyncFunction
        }

        if (!bluetoothAdapter.isMultipleAdvertisementSupported) {
          promise.resolve(buildDiagnosticJson(false, "ERR_UNSUPPORTED", "BLE advertising unsupported on this device", bluetoothAdapter))
          return@AsyncFunction
        }

        advertiser = bluetoothAdapter.bluetoothLeAdvertiser
        if (advertiser == null) {
          promise.resolve(buildDiagnosticJson(false, "ERR_ADVERTISER_NULL", "Bluetooth LE Advertiser is not available", bluetoothAdapter))
          return@AsyncFunction
        }

        // Safety: Stop any existing advertisement to prevent duplicate races
        if (advertiseCallback != null) {
          try {
            advertiser?.stopAdvertising(advertiseCallback)
          } catch (e: Exception) {}
          advertiseCallback = null
        }

        val settings = AdvertiseSettings.Builder()
          .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY)
          .setConnectable(false)
          .setTimeout(0)
          .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_HIGH)
          .build()

        val payloadBytes = payload.toByteArray(Charsets.UTF_8)
        Log.d("ApasBleAdvertiser", "Payload size=${payloadBytes.size} bytes")

        // Primary Advertisement: Broadcasts the Service UUID
        val data = AdvertiseData.Builder()
          .setIncludeDeviceName(false)
          .setIncludeTxPowerLevel(false)
          .addServiceUuid(ParcelUuid.fromString(uuid))
          .build()

        // Scan Response: Broadcasts the Service Data when queried
        // This splits the payload across two BLE packets to bypass the strict 31-byte limit
        val scanResponse = AdvertiseData.Builder()
          .setIncludeDeviceName(false)
          .setIncludeTxPowerLevel(false)
          .addServiceData(ParcelUuid.fromString(uuid), payloadBytes)
          .build()

        advertiseCallback = object : AdvertiseCallback() {
          override fun onStartSuccess(settingsInEffect: AdvertiseSettings?) {
            super.onStartSuccess(settingsInEffect)
            promise.resolve(buildDiagnosticJson(true, "SUCCESS", "Successfully started advertising", bluetoothAdapter))
          }

          override fun onStartFailure(errorCode: Int) {
            super.onStartFailure(errorCode)
            val errorString = when (errorCode) {
              1 -> "ADVERTISE_FAILED_DATA_TOO_LARGE"
              2 -> "ADVERTISE_FAILED_TOO_MANY_ADVERTISERS"
              3 -> "ADVERTISE_FAILED_ALREADY_STARTED"
              4 -> "ADVERTISE_FAILED_INTERNAL_ERROR"
              5 -> "ADVERTISE_FAILED_FEATURE_UNSUPPORTED"
              else -> "UNKNOWN_ERROR_$errorCode"
            }
            promise.resolve(buildDiagnosticJson(false, errorString, "Native failure ($errorCode). Payload size: ${payloadBytes.size} bytes", bluetoothAdapter))
          }
        }

        advertiser?.startAdvertising(settings, data, scanResponse, advertiseCallback)

      } catch (e: Exception) {
        val bluetoothManager = appContext.reactContext?.getSystemService(Context.BLUETOOTH_SERVICE) as? BluetoothManager
        promise.resolve(buildDiagnosticJson(false, "ERR_EXCEPTION", e.message ?: "Unknown error", bluetoothManager?.adapter))
      }
    }

    AsyncFunction("stopAdvertising") { promise: Promise ->
      try {
        if (advertiser != null && advertiseCallback != null) {
          advertiser?.stopAdvertising(advertiseCallback)
          advertiseCallback = null
        }
        val json = JSONObject()
        json.put("success", true)
        promise.resolve(json.toString())
      } catch (e: Exception) {
        val json = JSONObject()
        json.put("success", false)
        json.put("message", e.message)
        promise.resolve(json.toString())
      }
    }
  }
}
