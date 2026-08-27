const mongoose = require('mongoose');

const giftSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    coinCost: {
        type: Number,
        required: true,
        min: 0
    },
    lottieAnimationUrl: {
        type: String,
        required: true
    }
}, { timestamps: true });

module.exports = mongoose.model('Gift', giftSchema);
