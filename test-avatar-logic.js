// Test the avatar URL logic
function getAvatarUrl(userOrPath) {
    if (!userOrPath) return null;
    
    let avatarPath = typeof userOrPath === 'string' 
        ? userOrPath 
        : userOrPath.avatar || userOrPath.photo;
    
    if (!avatarPath) return null;
    
    console.log('1. Original path:', avatarPath);
    
    if (avatarPath.startsWith('http://') || avatarPath.startsWith('https://')) {
        console.log('2. Already full URL');
        return avatarPath;
    }
    
    if (avatarPath.startsWith('public/')) {
        avatarPath = avatarPath.substring(7);
        console.log('2. After removing public/:', avatarPath);
    }
    
    if (!avatarPath.startsWith('/')) {
        avatarPath = '/' + avatarPath;
        console.log('3. Added leading slash:', avatarPath);
    }
    
    const finalUrl = `http://localhost:4000${avatarPath}`;
    console.log('4. Final URL:', finalUrl);
    return finalUrl;
}

// Test
const user = {
    name: 'James Beka',
    avatar: 'public/avatars/women/woman11.jpg'
};

console.log('\n=== Testing Avatar URL Generation ===\n');
const result = getAvatarUrl(user);
console.log('\n=== Result ===');
console.log('Generated:', result);
console.log('Expected: ', 'http://localhost:4000/avatars/women/woman11.jpg');
console.log('Match:', result === 'http://localhost:4000/avatars/women/woman11.jpg' ? '✅' : '❌');
