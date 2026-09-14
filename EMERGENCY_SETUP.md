# Emergency SMS & Voice Call Setup

## To receive real SMS and phone calls on your mobile:

### 1. Sign up for Twilio (Free Trial Available)
- Go to https://www.twilio.com
- Sign up for a free account (includes $15 credit)
- Get your Account SID and Auth Token from the dashboard
- Get a Twilio phone number

### 2. Configure Backend
```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env` file with your Twilio credentials:
```
TWILIO_ACCOUNT_SID=your_actual_account_sid
TWILIO_AUTH_TOKEN=your_actual_auth_token  
TWILIO_PHONE_NUMBER=+1234567890
```

### 3. Start Backend Server
```bash
npm run dev
```

### 4. Update Frontend Environment
Create `.env` in project root:
```
REACT_APP_TWILIO_PHONE_NUMBER=+1234567890
```

### 5. Test Emergency System
- Add your real mobile number to emergency contacts
- Press SOS button
- You should receive actual SMS and voice call

## Alternative: Use WhatsApp Business API
For international users, consider WhatsApp Business API which is more cost-effective for global messaging.

## Current Status
- ✅ Mock system shows browser notifications
- ✅ Real Twilio integration ready
- ⚠️ Requires Twilio account setup
- ⚠️ Backend server needs to be running