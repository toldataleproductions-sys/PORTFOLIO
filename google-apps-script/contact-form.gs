const SPREADSHEET_ID = 'REPLACE_WITH_SPREADSHEET_ID';
const SHEET_NAME = 'Inquiries';
const RECIPIENT_EMAIL = 'toldataleproductions@gmail.com';

function doPost(e) {
  const payload = parsePayload(e);
  const sheet = getSheet();
  sheet.appendRow([
    new Date(),
    payload.name,
    payload.clientType,
    payload.businessName,
    payload.service,
    payload.meetingDateTime,
    payload.email,
    payload.phone,
    payload.message,
    payload.page,
    payload.userAgent,
  ]);

  MailApp.sendEmail({
    to: RECIPIENT_EMAIL,
    subject: `Portfolio inquiry from ${payload.name || 'a visitor'}`,
    htmlBody: buildEmailBody(payload),
  });

  return ContentService
    .createTextOutput(JSON.stringify({ success: true }))
    .setMimeType(ContentService.MimeType.JSON);
}

function parsePayload(e) {
  let data = {};
  if (e.postData && e.postData.type === 'application/json') {
    data = JSON.parse(e.postData.contents);
  } else {
    data = e.parameter || {};
  }
  return {
    name: data.name || '',
    clientType: data.clientType || '',
    businessName: data.businessName || '',
    service: data.service || '',
    meetingDateTime: data.meetingDateTime || '',
    email: data.email || '',
    phone: data.phone || '',
    message: data.message || '',
    page: data.page || '',
    userAgent: data.userAgent || '',
  };
}

function getSheet() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow([
      'Timestamp',
      'Name',
      'Client type',
      'Business name',
      'Service',
      'Meeting date/time',
      'Email',
      'Phone',
      'Message',
      'Page',
      'User agent',
    ]);
  }
  return sheet;
}

function buildEmailBody(payload) {
  return `
    <p><strong>New portfolio inquiry</strong></p>
    <p><strong>Name:</strong> ${payload.name}</p>
    <p><strong>Client type:</strong> ${payload.clientType}</p>
    <p><strong>Business name:</strong> ${payload.businessName}</p>
    <p><strong>Service:</strong> ${payload.service}</p>
    <p><strong>Meeting date/time:</strong> ${payload.meetingDateTime}</p>
    <p><strong>Email:</strong> ${payload.email}</p>
    <p><strong>Phone:</strong> ${payload.phone}</p>
    <p><strong>Message:</strong><br>${payload.message.replace(/\n/g, '<br>')}</p>
  `;
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ success: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
