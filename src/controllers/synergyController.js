const Synergy = require('../models/Synergy');

exports.getSynergyScore = async (req, res) => {
    try {
        const { userA, userB } = req.params;
        const [sortedUserA, sortedUserB] = [userA, userB].sort();

        let synergy = await Synergy.findOne({ userA: sortedUserA, userB: sortedUserB });

        if (!synergy) {
            synergy = { userA: sortedUserA, userB: sortedUserB, score: 0 };
        }

        res.json({ success: true, data: synergy });
    } catch (error) {
        console.error('Error fetching synergy score:', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};
