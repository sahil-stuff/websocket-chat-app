/**
 * PublicUserDTO
 * 
 * Data Transfer Object for public user data representation.
 * Enforces strict privacy boundaries by removing all sensitive fields
 * (email, password, phone, security questions, etc.).
 */

/**
 * Maps a raw user document or plain object to a sanitized PublicUserDTO
 * 
 * @param {Object} user - Raw Mongoose document or plain object
 * @param {Object} [options] - Additional privacy context flags
 * @param {boolean} [options.isSelf=false] - Whether requester is viewing own profile
 * @param {boolean} [options.isFriend=false] - Whether requester is a confirmed friend
 * @returns {Object|null} PublicUserDTO object
 */
function toPublicUserDTO(user, options = {}) {
    if (!user) return null;

    const userObj = typeof user.toObject === 'function' ? user.toObject() : user;
    const isSelf = !!options.isSelf;
    const isFriend = !!options.isFriend;
    const isPrivate = userObj.privacySettings?.profileVisibility === 'private' || !!userObj.isPrivateAccount;

    const id = (userObj._id || userObj.id)?.toString() || '';
    const handle = userObj.handle || '';
    const name = userObj.name || '';
    const avatar = userObj.avatar || null;
    const bio = userObj.bio || '';
    const isVerified = !!userObj.isVerified;
    
    // Respect presence privacy settings
    const showOnline = userObj.privacySettings?.showOnlineStatus !== false;
    const showLastSeen = userObj.privacySettings?.showLastSeen !== false;

    const isOnline = showOnline ? !!userObj.isOnline : false;
    const lastSeen = showLastSeen ? (userObj.lastSeen || userObj.lastActive || null) : null;

    const followersCount = Array.isArray(userObj.followers) ? userObj.followers.length : (typeof userObj.followersCount === 'number' ? userObj.followersCount : 0);
    const followingCount = Array.isArray(userObj.following) ? userObj.following.length : (typeof userObj.followingCount === 'number' ? userObj.followingCount : 0);
    const friendsCount = Array.isArray(userObj.friends) ? userObj.friends.length : (typeof userObj.friendsCount === 'number' ? userObj.friendsCount : 0);

    return {
        id,
        handle,
        name,
        avatar,
        bio: (isPrivate && !isSelf && !isFriend) ? 'This account is private.' : bio,
        isVerified,
        isOnline,
        lastSeen,
        followersCount,
        followingCount,
        friendsCount,
        isPrivateAccount: isPrivate,
        isFriend: isSelf ? true : isFriend,
        createdAt: userObj.createdAt || null
    };
}

module.exports = {
    toPublicUserDTO
};
