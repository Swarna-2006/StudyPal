
import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Play, Pause, Square, RotateCcw, Home, Clock, Coffee, CheckCircle, Settings, X } from 'lucide-react';

interface Subject {
  id: string;
  name: string;
  color: string;
}

interface Topic {
  id: string;
  name: string;
  target_hours: number;
  completed_hours: number;
}

interface TimerSettings {
  pomodoro_work_minutes: number;
  pomodoro_short_break_minutes: number;
  pomodoro_long_break_minutes: number;
}

type TimerState = 'idle' | 'work' | 'break' | 'paused';

const Timer = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [selectedTopic, setSelectedTopic] = useState<string>('');
  const [timerState, setTimerState] = useState<TimerState>('idle');
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isWorkSession, setIsWorkSession] = useState(true);
  const [sessionCount, setSessionCount] = useState(0);
  const [currentSessionStart, setCurrentSessionStart] = useState<Date | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [timerSettings, setTimerSettings] = useState<TimerSettings>({
    pomodoro_work_minutes: 25,
    pomodoro_short_break_minutes: 5,
    pomodoro_long_break_minutes: 15,
  });
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    checkAuthAndLoadData();
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (selectedSubject) {
      loadTopics(selectedSubject);
    } else {
      setTopics([]);
      setSelectedTopic('');
    }
  }, [selectedSubject]);

  useEffect(() => {
    if (timerState === 'work' || timerState === 'break') {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleTimerComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [timerState]);

  const checkAuthAndLoadData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate('/auth');
      return;
    }
    await Promise.all([
      loadSubjects(user.id),
      loadTimerSettings(user.id),
      recordUserActivity(user.id),
      checkAndAwardBadges(user.id)
    ]);
  };

  const recordUserActivity = async (userId: string) => {
    try {
      await supabase.rpc('record_user_activity', { user_uuid: userId });
    } catch (error) {
      console.error('Error recording user activity:', error);
    }
  };

  const checkAndAwardBadges = async (userId: string) => {
    try {
      // Check study streak
      const { data: streakData } = await supabase.rpc('get_user_study_streak', { user_uuid: userId });
      const streak = streakData || 0;

      // Check existing badges
      const { data: existingBadges } = await supabase
        .from('user_badges')
        .select('badge_type')
        .eq('user_id', userId);

      const badgeTypes = existingBadges?.map(b => b.badge_type) || [];

      // Award streak badges
      const streakBadges = [
        { type: 'streak_3', threshold: 3, name: '3-Day Streak' },
        { type: 'streak_7', threshold: 7, name: '7-Day Streak' },
        { type: 'streak_30', threshold: 30, name: '30-Day Streak' },
        { type: 'streak_100', threshold: 100, name: '100-Day Streak' }
      ];

      for (const badge of streakBadges) {
        if (streak >= badge.threshold && !badgeTypes.includes(badge.type)) {
          await supabase
            .from('user_badges')
            .insert({
              user_id: userId,
              badge_type: badge.type
            });

          toast({
            title: `🏆 Badge Earned!`,
            description: `Congratulations! You've earned the ${badge.name} badge!`,
          });
        }
      }

      // Check total study hours for other badges
      const { data: sessionsData } = await supabase
        .from('study_sessions')
        .select('duration_minutes')
        .eq('user_id', userId);

      const totalHours = (sessionsData?.reduce((sum, session) => sum + session.duration_minutes, 0) || 0) / 60;

      const hourBadges = [
        { type: 'hours_10', threshold: 10, name: '10 Hours Studied' },
        { type: 'hours_50', threshold: 50, name: '50 Hours Studied' },
        { type: 'hours_100', threshold: 100, name: '100 Hours Studied' },
        { type: 'hours_500', threshold: 500, name: '500 Hours Studied' }
      ];

      for (const badge of hourBadges) {
        if (totalHours >= badge.threshold && !badgeTypes.includes(badge.type)) {
          await supabase
            .from('user_badges')
            .insert({
              user_id: userId,
              badge_type: badge.type
            });

          toast({
            title: `🏆 Badge Earned!`,
            description: `Congratulations! You've earned the ${badge.name} badge!`,
          });
        }
      }
    } catch (error) {
      console.error('Error checking badges:', error);
    }
  };

  const loadTimerSettings = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('user_settings')
        .select('pomodoro_work_minutes, pomodoro_short_break_minutes, pomodoro_long_break_minutes')
        .eq('id', userId)
        .single();

      if (error) throw error;

      if (data) {
        const settings = {
          pomodoro_work_minutes: data.pomodoro_work_minutes || 25,
          pomodoro_short_break_minutes: data.pomodoro_short_break_minutes || 5,
          pomodoro_long_break_minutes: data.pomodoro_long_break_minutes || 15,
        };
        setTimerSettings(settings);
        setTimeLeft(settings.pomodoro_work_minutes * 60);
      }
    } catch (error) {
      console.error('Error loading timer settings:', error);
    }
  };

  const saveTimerSettings = async (settings: TimerSettings) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('user_settings')
        .update({
          pomodoro_work_minutes: settings.pomodoro_work_minutes,
          pomodoro_short_break_minutes: settings.pomodoro_short_break_minutes,
          pomodoro_long_break_minutes: settings.pomodoro_long_break_minutes,
        })
        .eq('id', user.id);

      if (error) throw error;

      setTimerSettings(settings);
      setTimeLeft(settings.pomodoro_work_minutes * 60);
      setShowSettings(false);
      toast({
        title: "Settings saved! ⚙️",
        description: "Timer settings have been updated.",
      });
    } catch (error) {
      console.error('Error saving timer settings:', error);
      toast({
        title: "Error",
        description: "Failed to save timer settings.",
        variant: "destructive",
      });
    }
  };

  const loadSubjects = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('subjects')
        .select('id, name, color')
        .eq('user_id', userId)
        .order('name');

      if (error) throw error;
      setSubjects(data || []);
    } catch (error) {
      console.error('Error loading subjects:', error);
      toast({
        title: "Error",
        description: "Failed to load subjects.",
        variant: "destructive",
      });
    }
  };

  const loadTopics = async (subjectId: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('topics')
        .select('id, name, target_hours, completed_hours')
        .eq('subject_id', subjectId)
        .eq('user_id', user.id)
        .order('name');

      if (error) throw error;
      setTopics(data || []);
    } catch (error) {
      console.error('Error loading topics:', error);
      toast({
        title: "Error",
        description: "Failed to load topics.",
        variant: "destructive",
      });
    }
  };

  const handleTimerComplete = async () => {
    setTimerState('idle');
    
    if (isWorkSession) {
      toast({
        title: "Great work! 🎉",
        description: "Work session completed! Time for a break.",
      });
      
      await saveStudySession();
      setSessionCount(prev => prev + 1);
      
      const isLongBreak = (sessionCount + 1) % 4 === 0;
      setTimeLeft(isLongBreak ? timerSettings.pomodoro_long_break_minutes * 60 : timerSettings.pomodoro_short_break_minutes * 60);
      setIsWorkSession(false);
      
      toast({
        title: isLongBreak ? "Long break time! ☕" : "Short break time! 🍃",
        description: `Take a ${isLongBreak ? timerSettings.pomodoro_long_break_minutes : timerSettings.pomodoro_short_break_minutes} minute break to recharge.`,
      });
    } else {
      toast({
        title: "Break over! 💪",
        description: "Ready for another productive session?",
      });
      
      setTimeLeft(timerSettings.pomodoro_work_minutes * 60);
      setIsWorkSession(true);
    }
  };

  const finishEarly = async () => {
    if (!isWorkSession || !currentSessionStart) return;

    const actualMinutes = Math.ceil((Date.now() - currentSessionStart.getTime()) / (1000 * 60));
    
    setTimerState('idle');
    await saveStudySession(actualMinutes);
    
    toast({
      title: "Session finished early! ✅",
      description: `${actualMinutes} minutes logged for your study tracking.`,
    });
    
    resetTimer();
  };

  const saveStudySession = async (customDuration?: number) => {
    if (!selectedSubject || !currentSessionStart) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const duration = customDuration || timerSettings.pomodoro_work_minutes;

      const { error } = await supabase
        .from('study_sessions')
        .insert({
          user_id: user.id,
          subject_id: selectedSubject,
          topic_id: selectedTopic && selectedTopic !== 'no-topic' ? selectedTopic : null,
          duration_minutes: duration,
          session_type: 'pomodoro',
          started_at: currentSessionStart.toISOString(),
          completed_at: new Date().toISOString()
        });

      if (error) throw error;

      // Update topic progress if topic is selected
      if (selectedTopic && selectedTopic !== 'no-topic') {
        const hours = duration / 60;
        const { data: topicData } = await supabase
          .from('topics')
          .select('completed_hours, target_hours')
          .eq('id', selectedTopic)
          .single();

        if (topicData) {
          const newCompletedHours = topicData.completed_hours + hours;
          const isCompleted = newCompletedHours >= topicData.target_hours;

          await supabase
            .from('topics')
            .update({
              completed_hours: newCompletedHours,
              is_completed: isCompleted,
              updated_at: new Date().toISOString()
            })
            .eq('id', selectedTopic);

          if (isCompleted) {
            toast({
              title: "🎯 Topic Completed!",
              description: "Congratulations! You've completed this topic!",
            });
          }
        }
      }

      // Update monthly tasks progress
      await updateMonthlyTasksProgress(user.id, selectedSubject, duration);

      // Check for new badges
      await checkAndAwardBadges(user.id);

      toast({
        title: "Session saved! 💾",
        description: `${duration} minutes logged for your study tracking.`,
      });
    } catch (error) {
      console.error('Error saving study session:', error);
      toast({
        title: "Error",
        description: "Failed to save study session.",
        variant: "destructive",
      });
    }
  };

  const updateMonthlyTasksProgress = async (userId: string, subjectId: string, minutes: number) => {
    try {
      const { data: tasks } = await supabase
        .from('monthly_tasks')
        .select('*')
        .eq('user_id', userId)
        .eq('subject_id', subjectId)
        .eq('is_completed', false);

      if (tasks && tasks.length > 0) {
        const hours = minutes / 60;
        
        for (const task of tasks) {
          const newCompletedHours = Math.min(task.completed_hours + hours, task.target_hours);
          const isCompleted = newCompletedHours >= task.target_hours;

          await supabase
            .from('monthly_tasks')
            .update({
              completed_hours: newCompletedHours,
              is_completed: isCompleted,
              updated_at: new Date().toISOString()
            })
            .eq('id', task.id);
        }
      }
    } catch (error) {
      console.error('Error updating monthly tasks:', error);
    }
  };

  const startTimer = () => {
    if (!selectedSubject && isWorkSession) {
      toast({
        title: "Select a subject",
        description: "Please choose a subject before starting your study session.",
        variant: "destructive",
      });
      return;
    }

    if (isWorkSession) {
      setCurrentSessionStart(new Date());
    }
    
    setTimerState(isWorkSession ? 'work' : 'break');
  };

  const pauseTimer = () => {
    setTimerState('paused');
  };

  const resumeTimer = () => {
    setTimerState(isWorkSession ? 'work' : 'break');
  };

  const resetTimer = () => {
    setTimerState('idle');
    setTimeLeft(isWorkSession ? timerSettings.pomodoro_work_minutes * 60 : (sessionCount % 4 === 3 ? timerSettings.pomodoro_long_break_minutes * 60 : timerSettings.pomodoro_short_break_minutes * 60));
    setCurrentSessionStart(null);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getProgress = () => {
    const totalTime = isWorkSession ? timerSettings.pomodoro_work_minutes * 60 : (sessionCount % 4 === 3 ? timerSettings.pomodoro_long_break_minutes * 60 : timerSettings.pomodoro_short_break_minutes * 60);
    return ((totalTime - timeLeft) / totalTime) * 100;
  };

  const selectedSubjectData = subjects.find(s => s.id === selectedSubject);
  const selectedTopicData = topics.find(t => t.id === selectedTopic);

  const handleSettingChange = (field: keyof TimerSettings, value: string) => {
    const numValue = parseInt(value);
    if (isNaN(numValue) || numValue < 1) return;
    
    let maxValue = 60;
    if (field === 'pomodoro_short_break_minutes') maxValue = 30;
    if (field === 'pomodoro_long_break_minutes') maxValue = 60;
    
    if (numValue > maxValue) return;
    
    setTimerSettings(prev => ({
      ...prev,
      [field]: numValue
    }));
  };

  const quickSetTimer = (workMins: number, shortBreak: number, longBreak: number) => {
    setTimerSettings({
      pomodoro_work_minutes: workMins,
      pomodoro_short_break_minutes: shortBreak,
      pomodoro_long_break_minutes: longBreak,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-700 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-100 mb-2">
              Study Timer {isWorkSession ? '📚' : '☕'}
            </h1>
            <p className="text-gray-600 dark:text-gray-300">
              {isWorkSession ? 'Focus time - let\'s get productive!' : 'Break time - recharge your mind!'}
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => setShowSettings(!showSettings)} variant="outline">
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </Button>
            <Button onClick={() => navigate('/')} variant="outline">
              <Home className="w-4 h-4 mr-2" />
              Dashboard
            </Button>
          </div>
        </div>

        {/* Timer Settings */}
        {showSettings && (
          <Card className="bg-white/95 dark:bg-gray-800/95 backdrop-blur border-0 shadow-xl mb-8">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-xl dark:text-gray-100">Timer Settings</CardTitle>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowSettings(false)}
                className="h-8 w-8"
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Quick Presets */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  Quick Presets
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Button
                    variant="outline"
                    onClick={() => quickSetTimer(25, 5, 15)}
                    className="h-auto p-3 flex flex-col items-center space-y-1"
                  >
                    <span className="font-semibold">Classic</span>
                    <span className="text-xs text-gray-500">25/5/15 min</span>
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => quickSetTimer(45, 10, 20)}
                    className="h-auto p-3 flex flex-col items-center space-y-1"
                  >
                    <span className="font-semibold">Extended</span>
                    <span className="text-xs text-gray-500">45/10/20 min</span>
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => quickSetTimer(15, 3, 10)}
                    className="h-auto p-3 flex flex-col items-center space-y-1"
                  >
                    <span className="font-semibold">Quick</span>
                    <span className="text-xs text-gray-500">15/3/10 min</span>
                  </Button>
                </div>
              </div>

              {/* Custom Settings */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Work Duration
                  </label>
                  <div className="flex items-center space-x-2">
                    <Input
                      type="number"
                      min="1"
                      max="60"
                      value={timerSettings.pomodoro_work_minutes}
                      onChange={(e) => handleSettingChange('pomodoro_work_minutes', e.target.value)}
                      className="text-center"
                    />
                    <span className="text-sm text-gray-500 dark:text-gray-400">min</span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">1-60 minutes</p>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Short Break
                  </label>
                  <div className="flex items-center space-x-2">
                    <Input
                      type="number"
                      min="1"
                      max="30"
                      value={timerSettings.pomodoro_short_break_minutes}
                      onChange={(e) => handleSettingChange('pomodoro_short_break_minutes', e.target.value)}
                      className="text-center"
                    />
                    <span className="text-sm text-gray-500 dark:text-gray-400">min</span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">1-30 minutes</p>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Long Break
                  </label>
                  <div className="flex items-center space-x-2">
                    <Input
                      type="number"
                      min="1"
                      max="60"
                      value={timerSettings.pomodoro_long_break_minutes}
                      onChange={(e) => handleSettingChange('pomodoro_long_break_minutes', e.target.value)}
                      className="text-center"
                    />
                    <span className="text-sm text-gray-500 dark:text-gray-400">min</span>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">1-60 minutes</p>
                </div>
              </div>

              {/* Current Preview */}
              <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
                <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Preview</h4>
                <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                  <div>Work session: <span className="font-medium">{timerSettings.pomodoro_work_minutes} minutes</span></div>
                  <div>Short break: <span className="font-medium">{timerSettings.pomodoro_short_break_minutes} minutes</span></div>
                  <div>Long break (every 4th): <span className="font-medium">{timerSettings.pomodoro_long_break_minutes} minutes</span></div>
                </div>
              </div>
              
              <div className="flex gap-3">
                <Button onClick={() => saveTimerSettings(timerSettings)} className="flex-1">
                  Save Settings
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setShowSettings(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Main Timer Card */}
        <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-xl mb-8">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl dark:text-gray-100">
              {isWorkSession ? 'Work Session' : 'Break Time'}
            </CardTitle>
            {isWorkSession && selectedSubjectData && (
              <div className="flex items-center justify-center gap-2 mt-2">
                <div 
                  className="w-3 h-3 rounded-full" 
                  style={{ backgroundColor: selectedSubjectData.color }}
                />
                <span className="text-gray-600 dark:text-gray-300">{selectedSubjectData.name}</span>
                {selectedTopicData && (
                  <>
                    <span className="text-gray-400 dark:text-gray-500">•</span>
                    <span className="text-gray-600 dark:text-gray-300">{selectedTopicData.name}</span>
                  </>
                )}
              </div>
            )}
          </CardHeader>
          <CardContent className="text-center space-y-6">
            {/* Timer Display */}
            <div className="relative">
              <div className="text-8xl font-mono font-bold text-gray-900 dark:text-gray-100 mb-4">
                {formatTime(timeLeft)}
              </div>
              <Progress value={getProgress()} className="h-3 mb-6" />
            </div>

            {/* Subject and Topic Selection */}
            {isWorkSession && timerState === 'idle' && (
              <div className="max-w-md mx-auto mb-6 space-y-4">
                <div>
                  <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select subject to study" />
                    </SelectTrigger>
                    <SelectContent>
                      {subjects.map((subject) => (
                        <SelectItem key={subject.id} value={subject.id}>
                          <div className="flex items-center gap-2">
                            <div 
                              className="w-3 h-3 rounded-full" 
                              style={{ backgroundColor: subject.color }}
                            />
                            {subject.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                {selectedSubject && topics.length > 0 && (
                  <div>
                    <Select value={selectedTopic} onValueChange={setSelectedTopic}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select topic (optional)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="no-topic">
                          <span className="text-gray-500">No specific topic</span>
                        </SelectItem>
                        {topics.map((topic) => (
                          <SelectItem key={topic.id} value={topic.id}>
                            <div className="flex items-center justify-between w-full">
                              <span>{topic.name}</span>
                              <span className="text-xs text-gray-500 ml-2">
                                {topic.completed_hours}h / {topic.target_hours}h
                              </span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {selectedSubject && topics.length === 0 && (
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    No topics created for this subject. You can add topics in the Subjects page.
                  </p>
                )}
              </div>
            )}

            {/* Timer Controls */}
            <div className="flex justify-center gap-4">
              {timerState === 'idle' && (
                <Button
                  onClick={startTimer}
                  size="lg"
                  className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 px-8"
                >
                  <Play className="w-5 h-5 mr-2" />
                  Start
                </Button>
              )}
              
              {(timerState === 'work' || timerState === 'break') && (
                <>
                  <Button
                    onClick={pauseTimer}
                    size="lg"
                    className="bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700 px-8"
                  >
                    <Pause className="w-5 h-5 mr-2" />
                    Pause
                  </Button>
                  
                  {isWorkSession && (
                    <Button
                      onClick={finishEarly}
                      size="lg"
                      className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 px-8"
                    >
                      <CheckCircle className="w-5 h-5 mr-2" />
                      Finish Early
                    </Button>
                  )}
                </>
              )}
              
              {timerState === 'paused' && (
                <Button
                  onClick={resumeTimer}
                  size="lg"
                  className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 px-8"
                >
                  <Play className="w-5 h-5 mr-2" />
                  Resume
                </Button>
              )}
              
              {timerState !== 'idle' && (
                <Button
                  onClick={resetTimer}
                  size="lg"
                  variant="outline"
                  className="px-8"
                >
                  <RotateCcw className="w-5 h-5 mr-2" />
                  Reset
                </Button>
              )}
            </div>

            {/* Session Info */}
            <div className="flex justify-center gap-8 text-sm text-gray-600 dark:text-gray-300 pt-4">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                <span>Sessions completed: {sessionCount}</span>
              </div>
              <div className="flex items-center gap-2">
                <Coffee className="w-4 h-4" />
                <span>Next: {sessionCount % 4 === 3 ? 'Long break' : 'Short break'}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Timer;
