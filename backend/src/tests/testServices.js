import { generateCampaignText, generateCampaignImage } from '../services/openaiService.js';
import { IS_MOCK_MODE } from '../config.js';

async function runTests() {
  console.log('🧪 Starting service integration tests...');
  console.log(`Sandbox Mode: ${IS_MOCK_MODE}`);
  
  try {
    console.log('\n1. Testing Text Generation...');
    const textResult = await generateCampaignText('Launch campaign for eco-friendly sneakers', 'Witty');
    console.log('✅ Text Generation Success!');
    console.log('----------------------------------------------------');
    console.log('Title (from SEO):', textResult.seo.title);
    console.log('Blog Post Snippet:', textResult.blogPost.substring(0, 150) + '...');
    console.log('Tweets:', textResult.tweets);
    console.log('SEO Keywords:', textResult.seo.keywords);
    console.log('----------------------------------------------------');

    console.log('\n2. Testing Image Generation...');
    const imageUrl = await generateCampaignImage('Launch campaign for eco-friendly sneakers', 0);
    console.log('✅ Image Generation Success!');
    console.log('----------------------------------------------------');
    console.log('Generated Image URL:', imageUrl);
    console.log('----------------------------------------------------');

    console.log('\n🎉 All tests passed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Test failed with error:', error);
    process.exit(1);
  }
}

runTests();
