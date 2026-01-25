const puppeteer = require('puppeteer');

async function testAvatarInBrowser() {
  let browser;
  try {
    console.log('🚀 Launching browser...');
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const page = await browser.newPage();
    
    // Enable console logging from the page
    page.on('console', msg => console.log('PAGE LOG:', msg.text()));
    
    console.log('📱 Navigating to http://localhost:5173...');
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle0', timeout: 15000 });
    
    // Wait a bit for React to render
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Check if we're on login page or already logged in
    const currentUrl = page.url();
    console.log('Current URL:', currentUrl);
    
    // Check for login form
    const hasLoginForm = await page.evaluate(() => {
      return document.querySelector('input[name="email"]') !== null ||
             document.querySelector('input[placeholder*="mail"]') !== null ||
             document.querySelector('form') !== null;
    });
    
    if (hasLoginForm) {
      console.log('🔐 Found login form, logging in...');
      
      // Try different selectors
      const emailInput = await page.$('input[name="email"]') || 
                         await page.$('input[type="email"]') ||
                         await page.$('input[placeholder*="mail"]');
      
      const passwordInput = await page.$('input[name="password"]') || 
                           await page.$('input[type="password"]');
      
      if (emailInput && passwordInput) {
        await emailInput.type('bekajames@gmail.com');
        await passwordInput.type('Apply@2021');
        
        // Find and click submit button
        const submitButton = await page.$('button[type="submit"]') ||
                            await page.$('button:has-text("Login")') ||
                            await page.$('button:has-text("Sign in")');
        
        if (submitButton) {
          await submitButton.click();
          console.log('⏳ Waiting for navigation...');
          await page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 10000 });
          console.log('✅ Logged in successfully!');
        }
      }
    } else {
      console.log('✅ Already logged in or no login form found');
    }
    
    // Wait for page to settle
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    console.log('👤 Navigating to profile page...');
    await page.goto('http://localhost:5173/profile', { waitUntil: 'networkidle0', timeout: 15000 });
    
    // Wait for profile to load
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    console.log('🔍 Checking for avatar images...');
    
    // Check all images on the page
    const images = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      return imgs.map(img => ({
        src: img.src,
        alt: img.alt,
        loaded: img.complete && img.naturalHeight !== 0,
        width: img.naturalWidth,
        height: img.naturalHeight,
        className: img.className
      }));
    });
    
    console.log(`\n📸 Found ${images.length} images on profile page:`);
    images.forEach((img, index) => {
      console.log(`\n  Image ${index + 1}:`);
      console.log(`    URL: ${img.src}`);
      console.log(`    Alt: ${img.alt}`);
      console.log(`    Loaded: ${img.loaded ? '✅' : '❌'}`);
      if (img.loaded) {
        console.log(`    Size: ${img.width}x${img.height}`);
      }
    });
    
    // Check specifically for avatar images
    const avatarImages = images.filter(img => 
      img.src.includes('avatar') || 
      img.src.includes('woman11') ||
      img.src.includes('woman') ||
      img.alt.toLowerCase().includes('james') ||
      img.alt.toLowerCase().includes('beka')
    );
    
    if (avatarImages.length > 0) {
      console.log('\n✅ AVATAR IMAGES FOUND:');
      avatarImages.forEach(img => {
        console.log(`  - ${img.src}`);
        console.log(`    Loaded: ${img.loaded ? '✅ YES' : '❌ NO'}`);
      });
    } else {
      console.log('\n⚠️  No avatar images with "avatar" or "woman" in URL found');
    }
    
    // Check for Avatar component with initials
    const initialsInfo = await page.evaluate(() => {
      const elements = Array.from(document.querySelectorAll('*'));
      const jbElements = elements.filter(el => el.textContent.trim() === 'JB');
      return jbElements.map(el => ({
        text: el.textContent,
        className: el.className,
        tagName: el.tagName
      }));
    });
    
    if (initialsInfo.length > 0) {
      console.log('\n⚠️  Found "JB" initials on page:');
      initialsInfo.forEach(info => {
        console.log(`    ${info.tagName}.${info.className}`);
      });
      console.log('    This means avatar image is NOT loading - showing fallback initials');
    } else {
      console.log('\n✅ No "JB" initials found - avatar image should be displaying!');
    }
    
    // Take a screenshot
    await page.screenshot({ path: '/tmp/profile-page.png', fullPage: true });
    console.log('\n📷 Screenshot saved to /tmp/profile-page.png');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

testAvatarInBrowser();
