const reminderService = require('./reminderService');

class Scheduler {
  constructor() {
    this.intervals = new Map();
    this.isRunning = false;
  }

  // Start the scheduler
  start() {
    if (this.isRunning) {
      console.log('Scheduler is already running');
      return;
    }

    this.isRunning = true;
    console.log('🕐 Reminder scheduler started');

    // Process reminders every 15 minutes
    this.scheduleReminderProcessing();
  }

  // Stop the scheduler
  stop() {
    if (!this.isRunning) {
      console.log('Scheduler is not running');
      return;
    }

    this.isRunning = false;
    
    // Clear all intervals
    for (const [name, interval] of this.intervals) {
      clearInterval(interval);
      console.log(`Stopped scheduler: ${name}`);
    }
    this.intervals.clear();

    console.log('🛑 Reminder scheduler stopped');
  }

  // Schedule reminder processing
  scheduleReminderProcessing() {
    const interval = setInterval(async () => {
      try {
        console.log('🔄 Processing pending reminders...');
        await reminderService.processPendingReminders();
        console.log('✅ Reminder processing completed');
      } catch (error) {
        console.error('❌ Error processing reminders:', error);
      }
    }, 15 * 60 * 1000); // 15 minutes

    this.intervals.set('reminderProcessing', interval);
    console.log('📅 Reminder processing scheduled (every 15 minutes)');
  }

  // Process reminders immediately (for testing)
  async processRemindersNow() {
    try {
      console.log('🔄 Processing reminders immediately...');
      await reminderService.processPendingReminders();
      console.log('✅ Immediate reminder processing completed');
    } catch (error) {
      console.error('❌ Error processing reminders immediately:', error);
      throw error;
    }
  }

  // Get scheduler status
  getStatus() {
    return {
      isRunning: this.isRunning,
      activeIntervals: Array.from(this.intervals.keys()),
      totalIntervals: this.intervals.size
    };
  }
}

module.exports = new Scheduler();
