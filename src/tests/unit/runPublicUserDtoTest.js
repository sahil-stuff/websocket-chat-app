const assert = require('assert');
const { toPublicUserDTO } = require('../../dtos/PublicUserDTO');

console.log('🧪 Running PublicUserDTO Unit Tests...');

try {
    // Test 1: null / undefined handling
    assert.strictEqual(toPublicUserDTO(null), null);
    assert.strictEqual(toPublicUserDTO(undefined), null);
    console.log('  ✅ Test 1 Passed: Handles null/undefined inputs');

    // Test 2: Sanitization & Projection
    const rawUser = {
        _id: '60d5ecb8b3b3a123456789ab',
        handle: 'alex_dev',
        name: 'Alex Developer',
        email: 'alex@example.com',
        password: 'hashed_password_123',
        phoneNumber: '+1234567890',
        securityQuestions: [{ question: 'Pet?', answer: 'Dog' }],
        walletBalance: 500,
        pushToken: 'push_token_abc',
        avatar: 'https://example.com/avatar.jpg',
        bio: 'Fullstack developer',
        isVerified: true,
        isOnline: true,
        lastSeen: new Date('2026-10-06T10:00:00Z'),
        followers: ['user2', 'user3'],
        following: ['user4'],
        friends: ['user5'],
        createdAt: new Date('2026-01-01T00:00:00Z')
    };

    const dto = toPublicUserDTO(rawUser);

    assert.strictEqual(dto.id, '60d5ecb8b3b3a123456789ab');
    assert.strictEqual(dto.handle, 'alex_dev');
    assert.strictEqual(dto.name, 'Alex Developer');
    assert.strictEqual(dto.avatar, 'https://example.com/avatar.jpg');
    assert.strictEqual(dto.bio, 'Fullstack developer');
    assert.strictEqual(dto.isVerified, true);
    assert.strictEqual(dto.isOnline, true);
    assert.strictEqual(dto.followersCount, 2);
    assert.strictEqual(dto.followingCount, 1);
    assert.strictEqual(dto.friendsCount, 1);
    assert.strictEqual(dto.isPrivateAccount, false);
    assert.strictEqual(dto.isFriend, false);

    // Verify sensitive fields are strictly excluded
    assert.strictEqual(dto.email, undefined);
    assert.strictEqual(dto.password, undefined);
    assert.strictEqual(dto.phoneNumber, undefined);
    assert.strictEqual(dto.securityQuestions, undefined);
    assert.strictEqual(dto.walletBalance, undefined);
    assert.strictEqual(dto.pushToken, undefined);
    console.log('  ✅ Test 2 Passed: PublicUserDTO correctly sanitizes sensitive fields (email, password, etc.)');

    // Test 3: Private profile bio redaction
    const privateUser = {
        _id: '60d5ecb8b3b3a123456789cd',
        handle: 'private_user',
        name: 'Private User',
        bio: 'Secret bio',
        privacySettings: { profileVisibility: 'private' }
    };

    const dtoNotFriend = toPublicUserDTO(privateUser, { isSelf: false, isFriend: false });
    assert.strictEqual(dtoNotFriend.isPrivateAccount, true);
    assert.strictEqual(dtoNotFriend.bio, 'This account is private.');

    const dtoFriend = toPublicUserDTO(privateUser, { isSelf: false, isFriend: true });
    assert.strictEqual(dtoFriend.isPrivateAccount, true);
    assert.strictEqual(dtoFriend.bio, 'Secret bio');
    console.log('  ✅ Test 3 Passed: Private bio redaction logic works correctly');

    // Test 4: Presence privacy settings
    const stealthUser = {
        _id: '60d5ecb8b3b3a123456789ef',
        handle: 'stealth',
        name: 'Stealth User',
        isOnline: true,
        lastSeen: new Date(),
        privacySettings: {
            showOnlineStatus: false,
            showLastSeen: false
        }
    };

    const dtoStealth = toPublicUserDTO(stealthUser);
    assert.strictEqual(dtoStealth.isOnline, false);
    assert.strictEqual(dtoStealth.lastSeen, null);
    console.log('  ✅ Test 4 Passed: Presence privacy settings respected');

    console.log('\n🎉 ALL PUBLIC USER DTO UNIT TESTS PASSED SUCCESSFULLY!');
} catch (err) {
    console.error('❌ PublicUserDTO Unit Test Failed:', err);
    process.exit(1);
}
