# SafeMind v2 - Mental Health Chatbot

A culturally-sensitive mental health support chatbot with Langflow integration, designed for persons with disabilities and East African communities.

## Features

- 🧠 AI-powered mental health support using Gemini AI via Langflow
- 🌍 Culturally relevant responses for East African contexts
- ♿ Accessibility-focused design for persons with disabilities
- 🛡️ Safety measures to prevent harmful responses
- 💬 Clean, intuitive chat interface

## Quick Start

1. Install dependencies:
```bash
npm run install-all
```

2. Configure your Langflow endpoint in `server/.env`

3. Start the application:
```bash
npm start
```

4. Open http://localhost:3000 in your browser

## Project Structure

- `/client` - React frontend application
- `/server` - Node.js backend API
- `/docs` - Documentation and setup guides

## Hackathon Setup

This project is designed for easy demonstration. The interface allows you to:
- Input mental health queries
- Process them through your Langflow pipeline
- Display culturally-appropriate responses
- Demonstrate safety features

## Configuration

Update `server/.env` with your Langflow settings:
```
LANGFLOW_URL=your_langflow_endpoint
LANGFLOW_FLOW_ID=your_flow_id
PORT=5000
```