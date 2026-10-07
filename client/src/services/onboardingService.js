import api from './api';

class OnboardingService {
  /**
   * Get onboarding status
   * @returns {Promise<Object>} Onboarding status { isOnboarded }
   */
  async getStatus() {
    const response = await api.get('/onboarding/status');
    return response.data;
  }

  /**
   * Complete onboarding
   * @returns {Promise<Object>} Updated status
   */
  async completeOnboarding() {
    const response = await api.patch('/onboarding/complete');
    return response.data;
  }
}

export default new OnboardingService();
