export interface CredentialSlipData {
  name: string;
  role: 'Student' | 'Faculty';
  identifierLabel: 'PRN' | 'Faculty Code';
  identifier: string;
  temporaryPassword: string;
}

export function printCredentialSlip(data: CredentialSlipData) {
  // Create an invisible iframe
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = 'none';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    console.error('Failed to access iframe document for printing');
    return;
  }

  const generatedAt = new Date().toLocaleString();

  // Generate HTML for the slip
  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>Credential Slip</title>
      <style>
        body {
          font-family: 'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
          color: #333;
          margin: 0;
          padding: 40px;
          background: #fff;
        }
        .container {
          max-width: 600px;
          margin: 0 auto;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 32px;
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }
        .header {
          text-align: center;
          border-bottom: 2px solid #e2e8f0;
          padding-bottom: 24px;
          margin-bottom: 32px;
        }
        .header h1 {
          margin: 0;
          color: #0f172a;
          font-size: 24px;
          font-weight: 700;
        }
        .header p {
          margin: 8px 0 0;
          color: #64748b;
          font-size: 14px;
          text-transform: uppercase;
          letter-spacing: 1px;
        }
        .info-grid {
          display: grid;
          grid-template-columns: 120px 1fr;
          gap: 16px 24px;
          margin-bottom: 32px;
        }
        .label {
          font-weight: 600;
          color: #475569;
          text-align: right;
        }
        .value {
          font-weight: 500;
          color: #0f172a;
        }
        .password-box {
          background-color: #f1f5f9;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          padding: 16px;
          text-align: center;
          margin-bottom: 32px;
        }
        .password-box .label {
          display: block;
          text-align: center;
          font-size: 14px;
          margin-bottom: 8px;
          color: #64748b;
        }
        .password-box .code {
          font-family: monospace;
          font-size: 24px;
          font-weight: 700;
          letter-spacing: 2px;
          color: #0f172a;
        }
        .instructions {
          background-color: #f8fafc;
          border-left: 4px solid #3b82f6;
          padding: 20px;
          border-radius: 0 6px 6px 0;
        }
        .instructions h3 {
          margin: 0 0 12px 0;
          font-size: 16px;
          color: #1e293b;
        }
        .instructions ol {
          margin: 0;
          padding-left: 20px;
          color: #475569;
          font-size: 14px;
          line-height: 1.6;
        }
        .instructions li {
          margin-bottom: 8px;
        }
        .footer {
          margin-top: 32px;
          text-align: center;
          font-size: 12px;
          color: #94a3b8;
          border-top: 1px dashed #e2e8f0;
          padding-top: 16px;
        }
        @media print {
          body {
            padding: 0;
            background: none;
          }
          .container {
            border: none;
            box-shadow: none;
            padding: 0;
          }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>APAS Attendance System</h1>
          <p>Official Credential Slip</p>
        </div>
        
        <div class="info-grid">
          <div class="label">Name:</div>
          <div class="value">${data.name}</div>
          
          <div class="label">Role:</div>
          <div class="value">${data.role}</div>
          
          <div class="label">${data.identifierLabel}:</div>
          <div class="value">${data.identifier}</div>
        </div>

        <div class="password-box">
          <div class="label">Temporary Password</div>
          <div class="code">${data.temporaryPassword}</div>
        </div>

        <div class="instructions">
          <h3>Login Instructions</h3>
          <ol>
            <li>Login using these credentials at the APAS portal.</li>
            <li><strong>You will be required to change your password</strong> on your first login.</li>
            <li>Keep these credentials strictly confidential.</li>
            <li>Contact your administrator immediately if these credentials are lost or compromised.</li>
          </ol>
        </div>

        <div class="footer">
          Generated on ${generatedAt}
        </div>
      </div>
    </body>
    </html>
  `;

  doc.open();
  doc.write(htmlContent);
  doc.close();

  iframe.contentWindow?.focus();
  setTimeout(() => {
    iframe.contentWindow?.print();
    setTimeout(() => {
      document.body.removeChild(iframe);
    }, 1000);
  }, 250);
}

export function printBulkCredentialSlips(dataArray: CredentialSlipData[]) {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = 'none';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }

  const generatedAt = new Date().toLocaleString();

  const slipsHtml = dataArray.map((data, index) => `
    <div class="slip">
      <div class="header">
        <h1>APAS Attendance System</h1>
        <p>Official Credential Slip</p>
      </div>
      <div class="info-grid">
        <div class="label">Name:</div>
        <div class="value">${data.name}</div>
        <div class="label">Role:</div>
        <div class="value">${data.role}</div>
        <div class="label">${data.identifierLabel}:</div>
        <div class="value">${data.identifier}</div>
      </div>
      <div class="password-box">
        <div class="label">Temporary Password</div>
        <div class="code">${data.temporaryPassword}</div>
      </div>
      <div class="instructions">
        <h3>Login Instructions</h3>
        <ol>
          <li>Login at the APAS portal.</li>
          <li><strong>Change password</strong> on first login.</li>
          <li>Keep credentials confidential.</li>
        </ol>
      </div>
      <div class="footer">
        Generated on ${generatedAt}
      </div>
    </div>
  `).join('');

  const htmlContent = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>Bulk Credential Slips</title>
      <style>
        body {
          font-family: 'Inter', 'Segoe UI', sans-serif;
          margin: 0;
          padding: 20px;
          background: #fff;
        }
        .grid-container {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
        }
        .slip {
          border: 1px dashed #94a3b8;
          padding: 20px;
          border-radius: 4px;
          page-break-inside: avoid;
        }
        .header { text-align: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; margin-bottom: 16px; }
        .header h1 { margin: 0; font-size: 16px; color: #0f172a; }
        .header p { margin: 4px 0 0; font-size: 10px; color: #64748b; text-transform: uppercase; }
        .info-grid { display: grid; grid-template-columns: 90px 1fr; gap: 8px 12px; margin-bottom: 16px; font-size: 13px; }
        .label { font-weight: 600; color: #475569; text-align: right; }
        .value { font-weight: 500; color: #0f172a; }
        .password-box { background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 4px; padding: 12px; text-align: center; margin-bottom: 16px; }
        .password-box .label { font-size: 12px; color: #64748b; margin-bottom: 4px; }
        .password-box .code { font-family: monospace; font-size: 18px; font-weight: 700; color: #0f172a; }
        .instructions { font-size: 11px; background: #f8fafc; border-left: 3px solid #3b82f6; padding: 12px; }
        .instructions h3 { margin: 0 0 8px 0; font-size: 12px; }
        .instructions ol { margin: 0; padding-left: 16px; }
        .footer { margin-top: 16px; text-align: center; font-size: 10px; color: #94a3b8; border-top: 1px dashed #e2e8f0; padding-top: 8px; }
        @media print {
          body { padding: 0; }
          .grid-container { gap: 10px; }
          .slip { border: 1px solid #000; }
        }
      </style>
    </head>
    <body>
      <div class="grid-container">
        ${slipsHtml}
      </div>
    </body>
    </html>
  `;

  doc.open();
  doc.write(htmlContent);
  doc.close();

  iframe.contentWindow?.focus();
  setTimeout(() => {
    iframe.contentWindow?.print();
    setTimeout(() => {
      document.body.removeChild(iframe);
    }, 1000);
  }, 250);
}
