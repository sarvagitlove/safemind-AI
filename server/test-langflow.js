const axios = require('axios');
require('dotenv').config();

// Test Langflow Connection
async function testLangflowConnection() {
  console.log('🧪 Testing Langflow Connection...\n');
  
  const langflowUrl = process.env.LANGFLOW_URL;
  const flowId = process.env.LANGFLOW_FLOW_ID;
  const apiKey = process.env.LANGFLOW_API_KEY;
  
  console.log(`📍 Langflow URL: ${langflowUrl}`);
  console.log(`🔑 Flow ID: ${flowId}`);
  console.log(`🗝️  API Key: ${apiKey ? 'Set' : 'Not set'}\n`);
  
  if (!langflowUrl || !flowId) {
    console.log('❌ Error: Missing Langflow configuration!');
    console.log('Please update your .env file with:');
    console.log('- LANGFLOW_URL (e.g., http://localhost:7860)');
    console.log('- LANGFLOW_FLOW_ID (get this from your Langflow interface)');
    return false;
  }
  
  try {
    // Test message
    const testMessage = "Hello, I'm feeling a bit anxious today. Can you help me?";
    
    const payload = {
      input_value: testMessage,
      output_type: "chat",
      input_type: "chat"
      // Removed tweaks to avoid conflict with input_value
    };

    const headers = {
      'Content-Type': 'application/json',
    };

    if (apiKey) {
      headers['Authorization'] = `Bearer ${apiKey}`;
    }

    console.log('🚀 Sending test message to Langflow...');
    console.log(`📝 Test message: "${testMessage}"`);
    
    const response = await axios.post(
      `${langflowUrl}/api/v1/run/${flowId}`,
      payload,
      { 
        headers,
        timeout: 30000
      }
    );
    
    console.log('\n✅ Success! Langflow responded:');
    console.log('📊 Response status:', response.status);
    
    if (response.data && response.data.outputs) {
      const outputs = response.data.outputs;
      if (outputs.length > 0 && outputs[0].outputs && outputs[0].outputs.length > 0) {
        const output = outputs[0].outputs[0];
        if (output.results && output.results.message && output.results.message.text) {
          console.log('💬 AI Response:', output.results.message.text);
        } else {
          console.log('📦 Raw response structure:', JSON.stringify(outputs, null, 2));
        }
      } else {
        console.log('📦 Full response:', JSON.stringify(response.data, null, 2));
      }
    } else {
      console.log('📦 Unexpected response format:', JSON.stringify(response.data, null, 2));
    }
    
    console.log('\n🎉 Langflow connection test successful!');
    return true;
    
  } catch (error) {
    console.log('\n❌ Langflow connection failed:');
    
    if (error.response) {
      console.log('📊 Status:', error.response.status);
      console.log('📄 Response:', JSON.stringify(error.response.data, null, 2));
    } else if (error.request) {
      console.log('🌐 Network error - could not reach Langflow server');
      console.log('💡 Make sure your Langflow server is running on:', langflowUrl);
    } else {
      console.log('🔧 Error details:', error.message);
    }
    
    console.log('\n🔍 Troubleshooting tips:');
    console.log('1. Ensure Langflow is running on the specified URL');
    console.log('2. Verify your Flow ID is correct');
    console.log('3. Check if your flow has the right input/output structure');
    console.log('4. Make sure your Gemini AI is properly configured in the flow');
    
    return false;
  }
}

// Run the test
if (require.main === module) {
  testLangflowConnection();
}

module.exports = { testLangflowConnection };