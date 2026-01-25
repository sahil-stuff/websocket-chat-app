const puppeteer = require('puppeteer');
const axios = require('axios');

async function testAvatarWithAuth() {
  let browser;
  try {
    // First, get the auth token via API
    console.log('🔐 Getting auth token via API...');
    const loginResponse = await axios.post('http://localhost:4000/api/auth/login', {
      email: 'bekajames@gmail.com',
      password: 'Apply@2021'
    });
    
    const token = loginResponse.data.data.token;
    const user = loginResponse.data.data.user;
    console.log('✅ Got token for:', user.name);
    console.log('   Avatar in DB:', user.avatar);
    
    // Now launch browser
    console.log('\n🚀 Launching browser...');
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    
    // Navigate to the app
    console.log('📱 Navigating to http://localhost:5173...');
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle0', timeout: 15000 });
    
    // Inject the auth token into localStorage
    console.log('💉 Injecting auth token into localStorage...');
    await page.evaluate((token, user) => {
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
    }, token, user);
    
    // Reload the page to apply the auth
    console.log('🔄 Reloading page with auth...');
    await page.reload({ waitUntil: 'networkidle0' });
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Navigate to profile
    console.log('👤 Navigating to profile page...');
    await page.goto('http://localhost:5173/profile', { waitUntil: 'networkidle0', timeout: 15000 });
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    console.log('🔍 Analyzing page content...');
    
    // Get page info
    const pageInfo = await page.evaluate(() => {
      return {
        title: document.title,
        url: window.location.href,
        hasImages: document.querySelectorAll('img').length,
        bodyText: document.body.innerText.substring(0, 200)
      };
    });
    
    console.log('\nPage Info:');
    console.log('  Title:', pageInfo.title);
    console.log('  URL:', pageInfo.url);
    console.log('  Images found:', pageInfo.hasImages);
    console.log('  Body text preview:', pageInfo.bodyText);
    
    // Check all images
    const images = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      return imgs.map(img => ({
        src: img.src,
        alt: img.alt,
        loaded: img.complete && img.naturalHeight !== 0,
        width: img.naturalWidth,
        height: img.naturalHeight
      }));
    });
    
    if (images.length > 0) {
      console.log(`\n📸 Found ${images.length} images:`);
      images.forEach((img, index) => {
        console.log(`\n  Image ${index + 1}:`);
        console.log(`    URL: ${img.src}`);
        console.log(`    Loaded: ${img.loaded ? '✅' : '❌'}`);
        if (img.loaded) {
          console.log(`    Size: ${img.width}x${img.height}`);
        }
      });
      
      // Check for avatar
      const avatarImg = images.find(img => 
        img.src.includes('woman11') || 
        img.src.includes('/avatars/')
      );
      
      if (avatarImg) {
        console.log('\n✅✅✅ AVATAR IMAGE FOUND AND', avatarImg.loaded ? 'LOADED!' : 'NOT LOADED');
        console.log('    URL:', avatarImg.src);
      } else {
        console.log('\n❌ No avatar image with woman11 or /avatars/ found');
      }
    } else {
      console.log('\n❌ No images found on page');
    }
    
    // Check for initials
    const hasInitials = await page.evaluate(() => {
      return document.body.innerText.includes('JB');
    });
    
    if (hasInitials) {
      console.log('\n⚠️  Page contains "JB" text - might be showing initials instead of avatar');
    }
    
    // Take screenshot
    await page.screenshot({ path: '/tmp/profile-authenticated.png', fullPage: true });
    console.log('\n📷 Screenshot saved to /tmp/profile-authenticated.png');
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

testAvatarWithAuth();
