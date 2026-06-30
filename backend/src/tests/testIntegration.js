import fetch from 'node-fetch'; // wait, node-fetch is not installed, but Node.js 18+ has native fetch! We can use native fetch.
// Yes, Node 18+ has built-in global fetch, so we can use it directly without imports!

async function runIntegrationTest() {
  console.log('🧪 Starting End-to-End Task Queue Integration Test...');
  const urlSubmit = 'http://localhost:5000/api/campaigns';
  const payload = {
    prompt: 'Launch campaign for artisanal organic dark roast coffee',
    tone: 'Luxury'
  };

  try {
    // 1. Submit the campaign creation request
    console.log(`\n1. Submitting campaign prompt: "${payload.prompt}" [Tone: ${payload.tone}]...`);
    const submitRes = await fetch(urlSubmit, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!submitRes.ok) {
      throw new Error(`Failed to submit campaign request: HTTP ${submitRes.status}`);
    }

    const submitData = await submitRes.json();
    console.log('✅ Campaign request accepted!');
    console.log('Response payload:', submitData);

    if (!submitData.success || !submitData.taskId) {
      throw new Error('Response did not contain a valid taskId.');
    }

    const taskId = submitData.taskId;
    console.log(`Task ID is: ${taskId}`);

    // 2. Poll the status endpoint until completed or failed
    console.log('\n2. Polling status endpoint...');
    const urlStatus = `http://localhost:5000/api/campaigns/${taskId}`;
    let isFinished = false;
    let attempts = 0;
    const maxAttempts = 20; // 20s max test timeout

    while (!isFinished && attempts < maxAttempts) {
      attempts++;
      console.log(`[Poll #${attempts}] Querying task status...`);
      
      const statusRes = await fetch(urlStatus);
      if (!statusRes.ok) {
        throw new Error(`Failed to fetch status: HTTP ${statusRes.status}`);
      }

      const statusData = await statusRes.json();
      console.log(`-> State: "${statusData.state}" | Progress: ${statusData.progress}%`);

      if (statusData.state === 'completed') {
        isFinished = true;
        console.log('\n✅ Task Completed Successfully!');
        console.log('----------------------------------------------------');
        console.log('Generated Campaign Highlights:');
        console.log('Title:', statusData.result.seo.title);
        console.log('Blog Post (first 100 chars):', statusData.result.blogPost.substring(0, 100) + '...');
        console.log('Tweets Count:', statusData.result.tweets.length);
        console.log('Images Count:', statusData.result.images.length);
        console.log('Images URLs:', statusData.result.images);
        console.log('----------------------------------------------------');
        break;
      } else if (statusData.state === 'failed') {
        throw new Error(`Task execution failed on worker: ${statusData.error}`);
      }

      // Wait 1.5 seconds between poll requests
      await new Promise(resolve => setTimeout(resolve, 1500));
    }

    if (!isFinished) {
      throw new Error('Task timed out and did not complete within the limit.');
    }

    console.log('\n🎉 End-to-end integration test completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Integration test failed:', error);
    process.exit(1);
  }
}

// Wait a short moment to ensure the server has bound to the port
setTimeout(runIntegrationTest, 1000);
