/**
 * Database-backed Integration Test for GET /api/online-users
 *
 * Verifies that User.find().select(...) executes cleanly against real MongoDB
 * without triggering MongoDB path collision error (Location31249) due to subdocument
 * select:false fields (e.g., securityQuestions.answerHash).
 */

require("dotenv").config();
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const request = require("supertest");
const assert = require("assert");

const app = require("../../app");
const User = require("../../models/User");
const dashboardController = require("../../controllers/dashboardController");

async function runOnlineUsersDbTests() {
    console.log("🧪 Running Database-Backed Online Users Integration Tests...");
    let mongod;

    try {
        mongod = await MongoMemoryServer.create();
        await mongoose.connect(mongod.getUri());
        console.log("  ✅ In-memory MongoDB connected");

        // 1. Seed online user with full sensitive credentials and security questions
        const onlineUser = await User.create({
            handle: "online_vip",
            name: "VIP Online User",
            email: "vip@private-domain.org",
            phoneNumber: "+15554443333",
            password: "SecureVipPassword123!",
            dateOfBirth: "1991-03-15",
            walletBalance: 9999,
            bio: "VIP member profile bio",
            isVerified: true,
            isOnline: true,
            securityQuestions: [
                { question: "Favorite city?", answerHash: "sha256_hashed_tokyo" },
                { question: "First school?", answerHash: "sha256_hashed_lincoln" }
            ],
            twoFactorAuth: {
                enabled: true,
                secret: "BASE32SECRETKEY",
                backupCodes: ["backup_code_alpha", "backup_code_beta"]
            },
            otpData: {
                codeHash: "otp_code_hash",
                attempts: 2
            }
        });

        // Seed an offline user to verify isOnline: true filtering
        await User.create({
            handle: "offline_contact",
            name: "Offline Contact",
            email: "offline@test.com",
            password: "Password123!",
            dateOfBirth: "1994-04-04",
            isOnline: false
        });

        // TEST 1: Direct Controller Execution with un-mocked Mongoose/MongoDB query
        console.log("\n  [Test 1] Executing dashboardController.getOnlineUsers directly against MongoDB...");
        let controllerStatusCode = null;
        let controllerPayload = null;

        const mockRes = {
            status(code) {
                controllerStatusCode = code;
                return this;
            },
            json(data) {
                controllerPayload = data;
                return this;
            }
        };

        await dashboardController.getOnlineUsers({}, mockRes);

        assert.strictEqual(controllerStatusCode, 200, "Controller must return HTTP 200");
        assert.strictEqual(controllerPayload.success, true, "Controller payload must have success: true");
        assert.strictEqual(controllerPayload.count, 1, "Only 1 online user should be returned");

        const targetUser = controllerPayload.users[0];

        // Public DTO fields verification
        assert.strictEqual(targetUser.handle, "online_vip");
        assert.strictEqual(targetUser.name, "VIP Online User");
        assert.strictEqual(targetUser.bio, "VIP member profile bio");
        assert.strictEqual(targetUser.isVerified, true);
        assert.strictEqual(targetUser.isOnline, true);
        assert.strictEqual(typeof targetUser.id, "string");
        assert.strictEqual(typeof targetUser.followersCount, "number");
        assert.strictEqual(typeof targetUser.followingCount, "number");
        assert.strictEqual(typeof targetUser.friendsCount, "number");

        // STRICT PRIVACY & SENSITIVE FIELD CHECKS (MUST BE UNDEFINED)
        assert.strictEqual(targetUser.email, undefined, "CRITICAL: email must be undefined");
        assert.strictEqual(targetUser.phoneNumber, undefined, "CRITICAL: phoneNumber must be undefined");
        assert.strictEqual(targetUser.password, undefined, "CRITICAL: password must be undefined");
        assert.strictEqual(targetUser.salt, undefined, "CRITICAL: salt must be undefined");
        assert.strictEqual(targetUser.walletBalance, undefined, "CRITICAL: walletBalance must be undefined");
        assert.strictEqual(targetUser.securityQuestions, undefined, "CRITICAL: securityQuestions must be undefined");
        assert.strictEqual(targetUser.answerHash, undefined, "CRITICAL: answerHash must be undefined");
        assert.strictEqual(targetUser.twoFactorAuth, undefined, "CRITICAL: twoFactorAuth must be undefined");
        assert.strictEqual(targetUser.otpData, undefined, "CRITICAL: otpData must be undefined");

        console.log("  ✅ Test 1 Passed: Real Mongoose query executed without MongoDB error 31249 and returned sanitized PublicUserDTO");

        // TEST 2: HTTP Route Execution via Express (/api/online-users)
        console.log("\n  [Test 2] Testing HTTP route GET /api/online-users via Supertest...");
        const regRes = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Requester",
                handle: "requester_handle",
                email: "requester@test.com",
                password: "Password123!",
                dateOfBirth: "1993-01-01"
            });

        assert.strictEqual(regRes.status, 201, "Requester registration must succeed");
        const authToken = regRes.body.data.token;
        assert(authToken, "Auth token must be generated");

        const httpRes1 = await request(app)
            .get("/api/online-users")
            .set("Authorization", "Bearer " + authToken);

        assert.strictEqual(httpRes1.status, 200, "GET /api/online-users must return HTTP 200");
        assert.strictEqual(httpRes1.body.success, true);
        assert(Array.isArray(httpRes1.body.users));

        const httpUser = httpRes1.body.users.find(u => u.handle === "online_vip");
        assert(httpUser, "VIP user must be present in HTTP response");
        assert.strictEqual(httpUser.email, undefined);
        assert.strictEqual(httpUser.securityQuestions, undefined);
        assert.strictEqual(httpUser.phoneNumber, undefined);

        console.log("  ✅ Test 2 Passed: Authenticated HTTP GET /api/online-users returned 200 OK with sanitized users");

        // TEST 3: Route Alias Inspection (/api/dashboard/online-users)
        console.log("\n  [Test 3] Checking route alias GET /api/dashboard/online-users...");
        const httpRes2 = await request(app)
            .get("/api/dashboard/online-users")
            .set("Authorization", "Bearer " + authToken);

        console.log("  ℹ️ /api/dashboard/online-users HTTP status:", httpRes2.status);
        if (httpRes2.status === 200) {
            console.log("  ✅ Route alias /api/dashboard/online-users is supported and returned 200 OK");
        } else if (httpRes2.status === 404) {
            console.log("  ℹ️ Route alias /api/dashboard/online-users is not mounted (404 Not Found), canonical route is /api/online-users");
        }

        console.log("\n🎉 ALL ONLINE USERS REAL-DATABASE INTEGRATION TESTS PASSED!");
    } catch (err) {
        console.error("❌ Online Users DB Integration Test Failed:", err);
        process.exitCode = 1;
    } finally {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
        if (mongod) {
            await mongod.stop();
        }
    }
}

runOnlineUsersDbTests();
