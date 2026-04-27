import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Clock, BookOpen, Target, Trophy, Play, User, Sun, Moon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useTheme } from "@/contexts/ThemeContext";

interface DashboardStats {
  totalWeeklyHours: number;
  totalWeeklyMinutes: number;
  currentStreak: number;
  weeklyProgress: number;
  totalSubjects: number;
  todayHours: number;
  todayMinutes: number;
}

interface Badge {
  badge_type: string;
  earned_at: string;
}

const Index = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { theme, toggleTheme } = useTheme();
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState<DashboardStats>({
    totalWeeklyHours: 0,
    totalWeeklyMinutes: 0,
    currentStreak: 0,
    weeklyProgress: 0,
    totalSubjects: 0,
    todayHours: 0,
    todayMinutes: 0,
  });
  const [badges, setBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkUser();
  }, []);

  const checkUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUser(user);
        await loadDashboardStats(user.id);
        await recordUserActivity(user.id);
      } else {
        navigate('/auth');
      }
    } catch (error) {
      console.error('Error checking user:', error);
      navigate('/auth');
    } finally {
      setLoading(false);
    }
  };

  const recordUserActivity = async (userId: string) => {
    try {
      await supabase.rpc('record_user_activity', { user_uuid: userId });
    } catch (error) {
      console.error('Error recording user activity:', error);
    }
  };

  const loadDashboardStats = async (userId: string) => {
    try {
      // Get subjects count
      const { data: subjects } = await supabase
        .from('subjects')
        .select('id')
        .eq('user_id', userId);

      // Get this week's study hours
      const startOfWeek = new Date();
      startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
      startOfWeek.setHours(0, 0, 0, 0);

      const { data: weekSessions } = await supabase
        .from('study_sessions')
        .select('duration_minutes')
        .eq('user_id', userId)
        .gte('started_at', startOfWeek.toISOString())
        .not('completed_at', 'is', null);

      // Get today's study hours
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const { data: todaySessions } = await supabase
        .from('study_sessions')
        .select('duration_minutes')
        .eq('user_id', userId)
        .gte('started_at', today.toISOString())
        .lt('started_at', tomorrow.toISOString())
        .not('completed_at', 'is', null);

      // Get study streak from database
      const { data: streakData } = await supabase.rpc('get_user_study_streak', { user_uuid: userId });

      // Get user badges
      const { data: userBadges } = await supabase
        .from('user_badges')
        .select('badge_type, earned_at')
        .eq('user_id', userId)
        .order('earned_at', { ascending: false })
        .limit(3);

      const totalWeeklyMinutes = weekSessions?.reduce((acc, session) => acc + session.duration_minutes, 0) || 0;
      const todayTotalMinutes = todaySessions?.reduce((acc, session) => acc + session.duration_minutes, 0) || 0;

      setStats({
        totalWeeklyHours: Math.floor(totalWeeklyMinutes / 60),
        totalWeeklyMinutes: totalWeeklyMinutes % 60,
        currentStreak: streakData || 0,
        weeklyProgress: Math.min((totalWeeklyMinutes / (20 * 60)) * 100, 100), // Assuming 20 hours weekly target
        totalSubjects: subjects?.length || 0,
        todayHours: Math.floor(todayTotalMinutes / 60),
        todayMinutes: todayTotalMinutes % 60,
      });

      setBadges(userBadges || []);
    } catch (error) {
      console.error('Error loading dashboard stats:', error);
      toast({
        title: "Error",
        description: "Failed to load dashboard statistics.",
        variant: "destructive",
      });
    }
  };

  const handleStartStudying = () => {
    navigate('/timer');
  };

  const formatBadgeType = (badgeType: string) => {
    switch (badgeType) {
      case 'first_session':
        return '🎯 First Session';
      case 'streak_3':
        return '🔥 3-Day Streak';
      case 'streak_7':
        return '🔥 7-Day Streak';
      case 'hours_10':
        return '📚 10 Hours';
      case 'hours_50':
        return '📚 50 Hours';
      default:
        return badgeType;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-700">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-700 p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-100 mb-2">
              Welcome back, {user?.user_metadata?.display_name || 'Student'}! 📚
            </h1>
            <p className="text-gray-600 dark:text-gray-300">Ready to make today productive?</p>
          </div>
          <div className="flex items-center gap-4">
            {/* Theme Toggle */}
            <div className="flex items-center space-x-3 bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-lg rounded-lg px-4 py-2">
              <Sun className="h-4 w-4 text-yellow-600" />
              <Switch
                checked={theme === 'dark'}
                onCheckedChange={toggleTheme}
                className="data-[state=checked]:bg-blue-600"
              />
              <Moon className="h-4 w-4 text-blue-600" />
            </div>
            <Button onClick={() => navigate('/profile')} variant="outline">
              <User className="w-4 h-4 mr-2" />
              Profile
            </Button>
          </div>
        </div>

        {/* Quick Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-lg hover:shadow-xl transition-all duration-300">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-300">Today's Study Time</CardTitle>
              <Clock className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {stats.todayHours}h {stats.todayMinutes}m
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Keep it up! 🎯</p>
            </CardContent>
          </Card>

          <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-lg hover:shadow-xl transition-all duration-300">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-300">Weekly Progress</CardTitle>
              <Target className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {stats.totalWeeklyHours}h {stats.totalWeeklyMinutes}m
              </div>
              <Progress value={stats.weeklyProgress} className="mt-2" />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{Math.round(stats.weeklyProgress)}% of weekly goal</p>
            </CardContent>
          </Card>

          <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-lg hover:shadow-xl transition-all duration-300">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-300">Study Streak</CardTitle>
              <Trophy className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.currentStreak} days</div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {stats.currentStreak > 0 ? 'Amazing streak! 🔥' : 'Start your streak today! 💪'}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-lg hover:shadow-xl transition-all duration-300">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600 dark:text-gray-300">Active Subjects</CardTitle>
              <BookOpen className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats.totalSubjects}</div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Subjects being tracked</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Action Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Start Studying Card */}
          <Card className="lg:col-span-2 bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-lg hover:shadow-xl transition-all duration-300">
            <CardHeader>
              <CardTitle className="text-2xl flex items-center gap-2 text-gray-900 dark:text-gray-100">
                <Play className="h-6 w-6 text-blue-600" />
                Ready to Study?
              </CardTitle>
              <CardDescription className="text-gray-600 dark:text-gray-400">
                Start a focused study session with our Pomodoro timer
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={handleStartStudying}
                size="lg"
                className="bg-gradient-to-r from-blue-600 to-purple-600 text-white hover:from-blue-700 hover:to-purple-700 font-semibold px-8 py-3"
              >
                Start Study Session
              </Button>
            </CardContent>
          </Card>

          {/* Recent Achievements */}
          <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2 dark:text-gray-100">
                <Trophy className="h-5 w-5 text-yellow-600" />
                Recent Achievements
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {badges.length > 0 ? (
                badges.map((badge, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300">
                      {formatBadgeType(badge.badge_type)}
                    </Badge>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 dark:text-gray-400 text-sm">
                  No achievements yet. Start studying to earn your first badge! 🏆
                </p>
              )}
              <Button variant="outline" size="sm" className="w-full mt-4" onClick={() => navigate('/profile')}>
                View All Badges
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <Button variant="outline" onClick={() => navigate('/subjects')} className="p-6 h-auto">
            <div className="text-center">
              <BookOpen className="h-8 w-8 mx-auto mb-2 text-blue-600" />
              <div className="font-semibold dark:text-gray-100">Manage Subjects</div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Add or edit your study topics</div>
            </div>
          </Button>
          
          <Button variant="outline" onClick={() => navigate('/analytics')} className="p-6 h-auto">
            <div className="text-center">
              <Target className="h-8 w-8 mx-auto mb-2 text-green-600" />
              <div className="font-semibold dark:text-gray-100">View Analytics</div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Track your study progress</div>
            </div>
          </Button>
          
          <Button variant="outline" onClick={() => navigate('/profile')} className="p-6 h-auto">
            <div className="text-center">
              <Trophy className="h-8 w-8 mx-auto mb-2 text-purple-600" />
              <div className="font-semibold dark:text-gray-100">Your Profile</div>
              <div className="text-sm text-gray-500 dark:text-gray-400">Achievements and settings</div>
            </div>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Index;
