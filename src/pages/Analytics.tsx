import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { useToast } from '@/hooks/use-toast';
import { Clock, TrendingUp, Target, Calendar, ArrowLeft, Trophy } from 'lucide-react';

interface AnalyticsData {
  weeklyHours: { subject: string; hours: number; color: string }[];
  dailyProgress: { day: string; hours: number }[];
  subjectDistribution: { name: string; value: number; color: string }[];
  monthlyStats: {
    totalHours: number;
    averageDaily: number;
    streak: number;
    completedSessions: number;
  };
}

const Analytics = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [analytics, setAnalytics] = useState<AnalyticsData>({
    weeklyHours: [],
    dailyProgress: [],
    subjectDistribution: [],
    monthlyStats: {
      totalHours: 0,
      averageDaily: 0,
      streak: 0,
      completedSessions: 0
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthAndLoadAnalytics();
  }, []);

  const checkAuthAndLoadAnalytics = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate('/auth');
      return;
    }
    await loadAnalytics(user.id);
  };

  const loadAnalytics = async (userId: string) => {
    try {
      // Get date ranges
      const now = new Date();
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      startOfWeek.setHours(0, 0, 0, 0);

      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      // Get subjects
      const { data: subjects } = await supabase
        .from('subjects')
        .select('id, name, color')
        .eq('user_id', userId);

      // Get weekly study sessions
      const { data: weekSessions } = await supabase
        .from('study_sessions')
        .select('subject_id, duration_minutes, started_at')
        .eq('user_id', userId)
        .gte('started_at', startOfWeek.toISOString())
        .not('completed_at', 'is', null);

      // Get monthly study sessions
      const { data: monthSessions } = await supabase
        .from('study_sessions')
        .select('duration_minutes, started_at')
        .eq('user_id', userId)
        .gte('started_at', startOfMonth.toISOString())
        .not('completed_at', 'is', null);

      // Get study streak from database
      const { data: streakData } = await supabase.rpc('get_user_study_streak', { user_uuid: userId });

      // Process weekly hours by subject
      const weeklyHours = (subjects || []).map(subject => {
        const subjectSessions = weekSessions?.filter(s => s.subject_id === subject.id) || [];
        const totalMinutes = subjectSessions.reduce((acc, s) => acc + s.duration_minutes, 0);
        return {
          subject: subject.name,
          hours: Math.round((totalMinutes / 60) * 10) / 10,
          color: subject.color
        };
      }).filter(item => item.hours > 0);

      // Process daily progress for the week
      const dailyProgress = [];
      for (let i = 0; i < 7; i++) {
        const day = new Date(startOfWeek);
        day.setDate(startOfWeek.getDate() + i);
        const dayEnd = new Date(day);
        dayEnd.setDate(day.getDate() + 1);

        const daySessions = weekSessions?.filter(s => {
          const sessionDate = new Date(s.started_at);
          return sessionDate >= day && sessionDate < dayEnd;
        }) || [];

        const totalMinutes = daySessions.reduce((acc, s) => acc + s.duration_minutes, 0);
        dailyProgress.push({
          day: day.toLocaleDateString('en-US', { weekday: 'short' }),
          hours: Math.round((totalMinutes / 60) * 10) / 10
        });
      }

      // Process subject distribution
      const subjectDistribution = weeklyHours.map(item => ({
        name: item.subject,
        value: item.hours,
        color: item.color
      }));

      // Calculate monthly stats
      const totalMonthlyMinutes = monthSessions?.reduce((acc, s) => acc + s.duration_minutes, 0) || 0;
      const totalMonthlyHours = totalMonthlyMinutes / 60;
      const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const averageDaily = totalMonthlyHours / daysInMonth;

      setAnalytics({
        weeklyHours,
        dailyProgress,
        subjectDistribution,
        monthlyStats: {
          totalHours: Math.round(totalMonthlyHours * 10) / 10,
          averageDaily: Math.round(averageDaily * 10) / 10,
          streak: streakData || 0,
          completedSessions: monthSessions?.length || 0
        }
      });
    } catch (error) {
      console.error('Error loading analytics:', error);
      toast({
        title: "Error",
        description: "Failed to load analytics data.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-700">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 dark:border-blue-400"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-700">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <Button 
              onClick={() => navigate('/')} 
              variant="outline" 
              size="sm" 
              className="flex items-center gap-2 bg-white/80 dark:bg-gray-800/80 backdrop-blur border-gray-200 dark:border-gray-700 hover:bg-white dark:hover:bg-gray-800 transition-all duration-200 shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Button>
          </div>
          
          <div className="text-center space-y-3">
            <h1 className="text-4xl lg:text-5xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 dark:from-blue-400 dark:via-purple-400 dark:to-indigo-400 bg-clip-text text-transparent leading-tight">
              Study Analytics 📊
            </h1>
            <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              Track your progress and identify patterns in your learning journey
            </p>
          </div>
        </div>

        {/* Monthly Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card className="bg-white/90 dark:bg-gray-800/90 backdrop-blur border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-sm font-semibold text-gray-700 dark:text-gray-300">Monthly Total</CardTitle>
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <Clock className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-3xl font-bold text-gray-900 dark:text-white">{analytics.monthlyStats.totalHours}h</div>
              <p className="text-sm text-gray-500 dark:text-gray-400">This month</p>
            </CardContent>
          </Card>

          <Card className="bg-white/90 dark:bg-gray-800/90 backdrop-blur border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-sm font-semibold text-gray-700 dark:text-gray-300">Daily Average</CardTitle>
              <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-3xl font-bold text-gray-900 dark:text-white">{analytics.monthlyStats.averageDaily}h</div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Per day this month</p>
            </CardContent>
          </Card>

          <Card className="bg-white/90 dark:bg-gray-800/90 backdrop-blur border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-sm font-semibold text-gray-700 dark:text-gray-300">Study Streak</CardTitle>
              <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
                <Trophy className="h-5 w-5 text-orange-600 dark:text-orange-400" />
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-3xl font-bold text-gray-900 dark:text-white">{analytics.monthlyStats.streak} days</div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Consecutive days</p>
            </CardContent>
          </Card>

          <Card className="bg-white/90 dark:bg-gray-800/90 backdrop-blur border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle className="text-sm font-semibold text-gray-700 dark:text-gray-300">Sessions</CardTitle>
              <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                <Target className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              </div>
            </CardHeader>
            <CardContent className="space-y-1">
              <div className="text-3xl font-bold text-gray-900 dark:text-white">{analytics.monthlyStats.completedSessions}</div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Completed this month</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <div>
          <Tabs defaultValue="weekly" className="space-y-6">
            <div className="flex justify-center">
              <TabsList className="grid w-full max-w-md grid-cols-3 bg-white/90 dark:bg-gray-800/90 backdrop-blur border border-gray-200 dark:border-gray-700 shadow-lg">
                <TabsTrigger 
                  value="weekly" 
                  className="data-[state=active]:bg-blue-600 data-[state=active]:text-white font-medium transition-all duration-200"
                >
                  Weekly Overview
                </TabsTrigger>
                <TabsTrigger 
                  value="subjects" 
                  className="data-[state=active]:bg-blue-600 data-[state=active]:text-white font-medium transition-all duration-200"
                >
                  Subject Distribution
                </TabsTrigger>
                <TabsTrigger 
                  value="daily" 
                  className="data-[state=active]:bg-blue-600 data-[state=active]:text-white font-medium transition-all duration-200"
                >
                  Daily Progress
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="weekly" className="space-y-6">
              <Card className="bg-white/90 dark:bg-gray-800/90 backdrop-blur border-0 shadow-lg">
                <CardHeader className="text-center space-y-2">
                  <CardTitle className="text-2xl font-bold text-gray-900 dark:text-white">
                    Hours by Subject (This Week)
                  </CardTitle>
                  <CardDescription className="text-gray-600 dark:text-gray-300">
                    Compare your study time across different subjects
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-6">
                  {analytics.weeklyHours.length > 0 ? (
                    <ResponsiveContainer width="100%" height={400}>
                      <BarChart data={analytics.weeklyHours}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="subject" />
                        <YAxis />
                        <Tooltip 
                          formatter={(value) => [`${value} hours`, 'Study Time']}
                          labelStyle={{ color: '#374151' }}
                          contentStyle={{ backgroundColor: '#f9fafb', border: '1px solid #e5e7eb' }}
                        />
                        <Bar dataKey="hours" fill="#3B82F6" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="text-center py-16 text-gray-500 dark:text-gray-400">
                      <Calendar className="h-16 w-16 mx-auto mb-4 opacity-50" />
                      <h3 className="text-xl font-semibold mb-2">No study sessions recorded this week</h3>
                      <p className="text-sm">Start studying to see your progress here!</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="subjects" className="space-y-6">
              <Card className="bg-white/90 dark:bg-gray-800/90 backdrop-blur border-0 shadow-lg">
                <CardHeader className="text-center space-y-2">
                  <CardTitle className="text-2xl font-bold text-gray-900 dark:text-white">
                    Subject Distribution
                  </CardTitle>
                  <CardDescription className="text-gray-600 dark:text-gray-300">
                    How your study time is distributed across subjects
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-6">
                  {analytics.subjectDistribution.length > 0 ? (
                    <ResponsiveContainer width="100%" height={400}>
                      <PieChart>
                        <Pie
                          data={analytics.subjectDistribution}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          outerRadius={120}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {analytics.subjectDistribution.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          formatter={(value) => [`${value} hours`, 'Study Time']}
                          contentStyle={{ backgroundColor: '#f9fafb', border: '1px solid #e5e7eb' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="text-center py-16 text-gray-500 dark:text-gray-400">
                      <Target className="h-16 w-16 mx-auto mb-4 opacity-50" />
                      <h3 className="text-xl font-semibold mb-2">No subject data available</h3>
                      <p className="text-sm">Add subjects and start studying to see distribution</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="daily" className="space-y-6">
              <Card className="bg-white/90 dark:bg-gray-800/90 backdrop-blur border-0 shadow-lg">
                <CardHeader className="text-center space-y-2">
                  <CardTitle className="text-2xl font-bold text-gray-900 dark:text-white">
                    Daily Study Hours (This Week)
                  </CardTitle>
                  <CardDescription className="text-gray-600 dark:text-gray-300">
                    Your daily study pattern throughout the week
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-6">
                  <ResponsiveContainer width="100%" height={400}>
                    <LineChart data={analytics.dailyProgress}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="day" />
                      <YAxis />
                      <Tooltip 
                        formatter={(value) => [`${value} hours`, 'Study Time']}
                        labelStyle={{ color: '#374151' }}
                        contentStyle={{ backgroundColor: '#f9fafb', border: '1px solid #e5e7eb' }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="hours" 
                        stroke="#3B82F6" 
                        strokeWidth={3}
                        dot={{ fill: '#3B82F6', strokeWidth: 2, r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
