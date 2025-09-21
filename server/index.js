const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

// Rate limiting for mental health safety
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 10, // limit each IP to 10 requests per windowMs
  message: {
    error: 'Too many requests. Please take a moment before continuing our conversation.',
    suggestion: 'If you need immediate help, please contact a mental health professional.'
  }
});

app.use(limiter);

// CORS configuration
const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:3000'];
app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));

app.use(express.json({ limit: '10mb' }));

// Input validation and safety checks
const validateInput = (input) => {
  if (!input || typeof input !== 'string') {
    return { isValid: false, message: 'Please provide a valid message.' };
  }
  
  if (input.length > (parseInt(process.env.MAX_INPUT_LENGTH) || 1000)) {
    return { isValid: false, message: 'Message is too long. Please keep it under 1000 characters.' };
  }
  
  // Basic safety checks for harmful content
  const harmfulPatterns = [
    /self.?harm/i,
    /suicide/i,
    /kill.?(myself|self)/i,
    /end.?it.?all/i
  ];
  
  const containsHarmfulContent = harmfulPatterns.some(pattern => pattern.test(input));
  
  if (containsHarmfulContent) {
    return { 
      isValid: false, 
      message: 'I notice you might be going through a difficult time. Please reach out to a mental health professional or crisis helpline immediately.',
      isEmergency: true
    };
  }
  
  return { isValid: true };
};

// Langflow API integration
const callLangflow = async (input, sessionId = null) => {
  try {
    const langflowUrl = process.env.LANGFLOW_URL;
    const flowId = process.env.LANGFLOW_FLOW_ID;
    const apiKey = process.env.LANGFLOW_API_KEY;
    
    if (!langflowUrl || !flowId) {
      throw new Error('Langflow configuration missing');
    }

    // Enhanced input with mental health context - send this to Langflow
    const enhancedInput = `You are SafeMind, a compassionate mental health support companion. Be warm, empathetic, and helpful. 

User: "${input}"

Respond as a caring mental health supporter. Be conversational, ask follow-up questions, and provide practical support. Keep response under 150 words.`;

    const payload = {
      input_value: enhancedInput, // Send the enhanced prompt to get better responses
      output_type: "chat",
      input_type: "chat"
    };

    if (sessionId) {
      payload.session_id = sessionId;
    }

    const headers = {
      'Content-Type': 'application/json',
    };

    if (apiKey) {
      headers['Authorization'] = `Bearer ${apiKey}`;
    }

    const response = await axios.post(
      `${langflowUrl}/api/v1/run/${flowId}`,
      payload,
      { 
        headers,
        timeout: 30000 // 30 second timeout
      }
    );

    console.log('Langflow response structure:', JSON.stringify(response.data, null, 2));

    return {
      success: true,
      data: response.data,
      sessionId: response.data.session_id || sessionId
    };
  } catch (error) {
    console.error('Langflow API Error:', error.response?.data || error.message);
    return {
      success: false,
      error: error.response?.data?.detail || error.message || 'Failed to process request'
    };
  }
};

// Function to get AI-generated follow-up questions
const generateAIFollowUpQuestions = async (userMessage, aiResponse) => {
  try {
    const langflowUrl = process.env.LANGFLOW_URL;
    const flowId = process.env.LANGFLOW_FLOW_ID;
    const apiKey = process.env.LANGFLOW_API_KEY;
    
    if (!langflowUrl || !flowId) {
      // Better fallback questions if Langflow not available
      const fallbackQuestions = [
        "What's been on your mind lately?",
        "How has this been affecting you?",
        "What would help you feel better right now?",
        "Is there anything specific you'd like to explore?",
        "What support do you feel you need most?"
      ];
      
      const shuffled = fallbackQuestions.sort(() => 0.5 - Math.random());
      return shuffled.slice(0, 2);
    }

    const followUpPrompt = `Based on this mental health conversation, generate 2 relevant, empathetic follow-up questions that would help the user open up more and feel supported.

User said: "${userMessage}"
AI responded: "${aiResponse}"

Generate exactly 2 short, caring questions (one per line) that:
1. Show you understand their situation
2. Encourage them to share more details
3. Are specific to what they mentioned
4. Feel supportive, not intrusive

Format: Just the questions, one per line, no numbering or extra text.`;

    const payload = {
      input_value: followUpPrompt,
      output_type: "chat",
      input_type: "chat"
    };

    const headers = {
      'Content-Type': 'application/json',
    };

    if (apiKey) {
      headers['Authorization'] = `Bearer ${apiKey}`;
    }

    const response = await axios.post(
      `${langflowUrl}/api/v1/run/${flowId}`,
      payload,
      { 
        headers,
        timeout: 15000 // Shorter timeout for follow-ups
      }
    );

    let followUpResponse = '';
    if (response.data && response.data.outputs) {
      const outputs = response.data.outputs;
      if (outputs.length > 0 && outputs[0].outputs && outputs[0].outputs.length > 0) {
        const output = outputs[0].outputs[0];
        if (output.results && output.results.message && output.results.message.text) {
          followUpResponse = output.results.message.text;
        }
      }
    }

    // Parse the AI-generated questions
    if (followUpResponse && followUpResponse.length > 10) {
      const questions = followUpResponse
        .split('\n')
        .map(q => q.trim())
        .filter(q => q.length > 5 && q.includes('?'))
        .slice(0, 2); // Take first 2 questions
      
      if (questions.length > 0) {
        console.log('AI-generated follow-up questions:', questions);
        return questions;
      }
    }

    // More varied fallback questions if AI generation fails
    const fallbackQuestions = [
      "What's been on your mind lately?",
      "How has this been affecting your daily life?",
      "What would help you feel better right now?",
      "Is there anything specific you'd like to talk about?",
      "What support do you feel you need most?",
      "How long have you been experiencing this?"
    ];
    
    // Return 2 random fallback questions
    const shuffled = fallbackQuestions.sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 2);

  } catch (error) {
    console.log('Follow-up generation failed, using fallback:', error.message);
    const fallbackQuestions = [
      "What's been on your mind lately?",
      "How has this been affecting your daily life?",
      "What would help you feel better right now?",
      "Is there anything specific you'd like to talk about?"
    ];
    
    const shuffled = fallbackQuestions.sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 2);
  }
};

// Chat endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { message, sessionId } = req.body;
    
    // Validate input
    const validation = validateInput(message);
    if (!validation.isValid) {
      return res.status(400).json({
        error: validation.message,
        isEmergency: validation.isEmergency || false,
        emergencyResources: validation.isEmergency ? [
          { name: 'National Suicide Prevention Lifeline', number: '988' },
          { name: 'Crisis Text Line', number: 'Text HOME to 741741' },
          { name: 'Emergency Services', number: '911' }
        ] : undefined
      });
    }

    // Call Langflow
    const result = await callLangflow(message, sessionId);
    
    if (!result.success) {
      return res.status(500).json({
        error: 'I apologize, but I\'m having trouble processing your request right now. Please try again in a moment.',
        technical_error: result.error
      });
    }

    // Extract response from Langflow result
    let botResponse = '';
    
    if (result.data && result.data.outputs) {
      // Parse Langflow response structure
      const outputs = result.data.outputs;
      if (outputs.length > 0 && outputs[0].outputs && outputs[0].outputs.length > 0) {
        const output = outputs[0].outputs[0];
        if (output.results && output.results.message && output.results.message.text) {
          botResponse = output.results.message.text;
        }
      }
    }

    // If no valid response from Gemini, throw an error
    if (!botResponse || botResponse.length < 5) {
      throw new Error('No valid response received from Gemini AI. Please check your Langflow configuration.');
    }

    console.log('Using Gemini AI response:', botResponse);

    // Ask Gemini to generate relevant follow-up questions based on the conversation
    const followUpSuggestions = await generateAIFollowUpQuestions(message, botResponse);

    res.json({
      response: botResponse,
      sessionId: result.sessionId,
      timestamp: new Date().toISOString(),
      followUpSuggestions: followUpSuggestions.slice(0, 2),
      disclaimer: 'This AI response is powered by Gemini AI through Langflow. For professional care, please contact a qualified mental health provider.',
      source: 'Gemini AI via Langflow'
    });

  } catch (error) {
    console.error('Chat endpoint error:', error);
    
    // More specific error messages
    let errorMessage = 'I apologize, but I\'m having trouble connecting to the AI service right now.';
    let technicalDetails = '';
    
    if (error.message.includes('Gemini AI')) {
      errorMessage = 'The AI service is not responding properly. Please check your Langflow configuration.';
      technicalDetails = 'Langflow/Gemini integration issue';
    } else if (error.response?.data) {
      errorMessage = 'There was an issue with the AI service. Please try again in a moment.';
      technicalDetails = error.response.data.detail || error.response.data.error || 'Langflow API error';
    } else if (error.code === 'ECONNREFUSED') {
      errorMessage = 'Cannot connect to Langflow. Please make sure Langflow is running on the configured URL.';
      technicalDetails = 'Connection refused to Langflow server';
    }

    res.status(500).json({
      error: errorMessage,
      technical_details: technicalDetails,
      langflow_url: process.env.LANGFLOW_URL,
      flow_id: process.env.LANGFLOW_FLOW_ID,
      suggestion: 'Check that Langflow is running and your flow ID is correct'
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Emergency resources endpoint
app.get('/api/emergency-resources', (req, res) => {
  res.json({
    global: [
      { name: 'International Association for Suicide Prevention', url: 'https://www.iasp.info/resources/Crisis_Centres/' },
      { name: 'Befrienders Worldwide', url: 'https://www.befrienders.org/' }
    ],
    eastAfrica: [
      { country: 'Kenya', name: 'Kenya Red Cross', number: '1199' },
      { country: 'Uganda', name: 'Mental Health Uganda', email: 'info@mentalhealthuganda.org' },
      { country: 'Tanzania', name: 'Samaritans Tanzania', email: 'samaritans@habari.co.tz' }
    ],
    disability: [
      { name: 'Disability Rights International', url: 'https://www.driadvocacy.org/' },
      { name: 'World Network of Users and Survivors of Psychiatry', url: 'https://www.wnusp.org/' }
    ]
  });
});

app.listen(PORT, () => {
  console.log(`SafeMind Server running on port ${PORT}`);
  console.log(`Langflow URL: ${process.env.LANGFLOW_URL}`);
  console.log(`Flow ID: ${process.env.LANGFLOW_FLOW_ID}`);
});