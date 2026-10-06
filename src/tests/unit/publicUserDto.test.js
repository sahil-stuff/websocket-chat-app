const { toPublicUserDTO } = require('../../dtos/PublicUserDTO');

describe('PublicUserDTO Unit Tests', () => {
    it('should return null when input user is null or undefined', () => {
        expect(toPublicUserDTO(null)).toBeNull();
        expect(toPublicUserDTO(undefined)).toBeNull();
    });

    it('should project raw user document into sanitized PublicUserDTO', () => {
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

        expect(dto).toEqual({
            id: '60d5ecb8b3b3a123456789ab',
            handle: 'alex_dev',
            name: 'Alex Developer',
            avatar: 'https://example.com/avatar.jpg',
            bio: 'Fullstack developer',
            isVerified: true,
            isOnline: true,
            lastSeen: new Date('2026-10-06T10:00:00Z'),
            followersCount: 2,
            followingCount: 1,
            friendsCount: 1,
            isPrivateAccount: false,
            isFriend: false,
            createdAt: new Date('2026-01-01T00:00:00Z')
        });

        // Verify sensitive fields are strictly excluded
        expect(dto.email).toBeUndefined();
        expect(dto.password).toBeUndefined();
        expect(dto.phoneNumber).toBeUndefined();
        expect(dto.securityQuestions).toBeUndefined();
        expect(dto.walletBalance).toBeUndefined();
        expect(dto.pushToken).toBeUndefined();
    });

    it('should redact bio for private account when viewer is not self or friend', () => {
        const privateUser = {
            _id: '60d5ecb8b3b3a123456789cd',
            handle: 'private_user',
            name: 'Private User',
            bio: 'Secret bio',
            privacySettings: { profileVisibility: 'private' }
        };

        const dtoNotFriend = toPublicUserDTO(privateUser, { isSelf: false, isFriend: false });
        expect(dtoNotFriend.isPrivateAccount).toBe(true);
        expect(dtoNotFriend.bio).toBe('This account is private.');

        const dtoFriend = toPublicUserDTO(privateUser, { isSelf: false, isFriend: true });
        expect(dtoFriend.isPrivateAccount).toBe(true);
        expect(dtoFriend.bio).toBe('Secret bio');
    });

    it('should respect presence privacy settings', () => {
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

        const dto = toPublicUserDTO(stealthUser);
        expect(dto.isOnline).toBe(false);
        expect(dto.lastSeen).toBeNull();
    });
});
