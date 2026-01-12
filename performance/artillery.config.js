/**
 * Performance Test Configuration
 * Using Artillery for load testing
 */

module.exports = {
  config: {
    target: 'http://localhost:3000',
    phases: [
      {
        duration: 60,
        arrivalRate: 10,
        name: 'Warm up'
      },
      {
        duration: 120,
        arrivalRate: 50,
        name: 'Sustained load'
      },
      {
        duration: 60,
        arrivalRate: 100,
        name: 'Stress test'
      }
    ],
    defaults: {
      headers: {
        'Content-Type': 'application/json'
      }
    }
  },
  scenarios: [
    {
      name: 'Authentication Performance',
      flow: [
        {
          post: {
            url: '/api/auth/register',
            json: {
              name: 'Test User {{ $randomNumber() }}',
              email: 'user{{ $randomNumber() }}@test.com',
              password: 'Password123!',
              handle: 'user{{ $randomNumber() }}',
              dateOfBirth: '1990-01-01'
            },
            capture: {
              json: '$.data.token',
              as: 'authToken'
            }
          }
        },
        {
          post: {
            url: '/api/auth/login',
            json: {
              email: 'user{{ $randomNumber() }}@test.com',
              password: 'Password123!'
            }
          }
        }
      ]
    },
    {
      name: 'Chat Performance',
      flow: [
        {
          post: {
            url: '/api/auth/login',
            json: {
              email: 'test@example.com',
              password: 'Password123!'
            },
            capture: {
              json: '$.data.token',
              as: 'authToken'
            }
          }
        },
        {
          get: {
            url: '/api/chats',
            headers: {
              Authorization: 'Bearer {{ authToken }}'
            }
          }
        },
        {
          post: {
            url: '/api/messages',
            headers: {
              Authorization: 'Bearer {{ authToken }}'
            },
            json: {
              chatId: '{{ chatId }}',
              content: 'Performance test message',
              type: 'text'
            }
          }
        }
      ]
    },
    {
      name: 'User Profile Performance',
      flow: [
        {
          get: {
            url: '/api/users/search?q=test'
          }
        },
        {
          get: {
            url: '/api/users/{{ userId }}'
          }
        }
      ]
    }
  ]
};
