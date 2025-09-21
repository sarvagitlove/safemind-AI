# SafeMind Hackathon Setup Guide

## Quick Start for Hackathon Demo

### Prerequisites
- Node.js (v14 or higher)
- Your Langflow server running
- Knowledge of your Langflow flow ID

### Step 1: Install Dependencies
```powershell
cd "c:\Users\mksar\Safemind-v2"
npm run install-all
```

### Step 2: Configure Langflow Connection
Edit `server/.env` and update these values:
```
LANGFLOW_URL=http://localhost:7860  # Your Langflow server URL
LANGFLOW_FLOW_ID=/api/v1/run/57d8663e-a3aa-4368-bc8c-20ca3d4fe249  # Get this from Langflow
LANGFLOW_API_KEY=your_api_key_if_needed  # Optional
```

### Step 3: Install Server Dependencies
```powershell
cd server
npm install
```

### Step 4: Start the Application
```powershell
cd ..
npm start
```

This will start both:
- Backend API on http://localhost:5000
- Frontend React app on http://localhost:3000

### For Hackathon Presentation:

1. **Demo Flow**: 
   - Open http://localhost:3000 in your browser
   - Show the clean, accessible interface
   - Demonstrate a conversation about mental health
   - Show how it connects to your Langflow pipeline

2. **Key Features to Highlight**:
   - Cultural sensitivity for East African contexts
   - Accessibility features for persons with disabilities
   - Safety measures for harmful content detection
   - Real-time connection to Langflow + Gemini AI
   - Emergency resource integration

3. **Safety Features**:
   - Input validation and length limits
   - Rate limiting to prevent abuse
   - Harmful content detection
   - Emergency resource display for crisis situations

### Troubleshooting:
- If Langflow connection fails, check the server logs
- Ensure your Langflow server is running and accessible
- Verify the flow ID is correct in your .env file

### Langflow Integration Notes:
The application expects your Langflow flow to:
- Accept input via "input_value" parameter
- Return responses in the standard Langflow output format
- Include your Gemini AI processing in the flow

Your flow will receive user messages and should return appropriate mental health responses.