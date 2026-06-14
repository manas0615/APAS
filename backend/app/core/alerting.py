"""
APAS Backend — Operational Alerting Abstraction

Provides a unified interface for sending critical operational alerts
(e.g., to Slack or Discord webhooks) for background failures that
would otherwise be silent.
"""

import httpx
from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger("apas.core.alerting")

async def send_critical_alert(message: str) -> None:
    """
    Send a critical alert to the configured webhook URL.
    Does not block the main application flow if the alert fails to send.
    """
    settings = get_settings()
    webhook_url = getattr(settings, "ALERT_WEBHOOK_URL", None)
    
    if not webhook_url:
        logger.warning("Critical alert triggered but ALERT_WEBHOOK_URL is not set.", extra={"alert_message": message})
        return
        
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            payload = {
                "content": f"🚨 **APAS CRITICAL ALERT** 🚨\nEnvironment: `{settings.ENVIRONMENT}`\nMessage: {message}"
            }
            response = await client.post(webhook_url, json=payload)
            response.raise_for_status()
            logger.info("Critical alert dispatched successfully.")
    except Exception as e:
        logger.error(f"Failed to dispatch critical alert: {e}")
