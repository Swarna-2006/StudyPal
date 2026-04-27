import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { User, Trophy, Clock, Target, Calendar, Home, Settings, Edit, LogOut } from 'lucide-react';
import ProfileEdit from '@/components/ProfileEdit';

interface UserProfile {
  id: string;
  display_name: string | null;
  email: string;
  avatar_url?: string | null;
  education_level?: string | null;
  field_of_study?: string | null;
  institution?: string | null;
  graduation_year?: number | null;
  created_at: string;
}

interface UserBadge {
  id: string;
  badge_type: string;
  earned_at: string;
}

interface ProfileStats {
  totalHours: number;
  totalSessions: number;
  currentStreak: number;
  totalSubjects: number;
  joinDate: string;
}

const Profile = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [badges, setBadges] = useState<UserBadge[]>([]);
  const [stats, setStats] = useState<ProfileStats>({
    totalHours: 0,
    totalSessions: 0,
    currentStreak: 0,
    totalSubjects: 0,
    joinDate: ''
  });
  const [loading, setLoading] = useState(true);
  const [editModalOpen, setEditModalOpen] = useState(false);

  const badgeDefinitions = {
    streak_3: { name: '3-Day Streak', emoji: '🔥', description: 'Study for 3 consecutive days' },
    streak_7: { name: '7-Day Streak', emoji: '⚡', description: 'Study for a full week' },
    streak_30: { name: '30-Day Streak', emoji: '💪', description: 'Study for 30 consecutive days' },
    hours_10: { name: '10 Hours', emoji: '📚', description: 'Complete 10 hours of study' },
    hours_50: { name: '50 Hours', emoji: '🎯', description: 'Complete 50 hours of study' },
    hours_100: { name: '100 Hours', emoji: '🏆', description: 'Complete 100 hours of study' },
    subjects_5: { name: '5 Subjects', emoji: '📖', description: 'Add 5 different subjects' },
    subjects_10: { name: '10 Subjects', emoji: '🤓', description: 'Add 10 different subjects' },
    sessions_50: { name: '50 Sessions', emoji: '💡', description: 'Complete 50 study sessions' },
    sessions_100: { name: '100 Sessions', emoji: '🎓', description: 'Complete 100 study sessions' },
    early_bird: { name: 'Early Bird', emoji: '🌅', description: 'Study before 7 AM' },
    night_owl: { name: 'Night Owl', emoji: '🦉', description: 'Study after 10 PM' },
  };

  useEffect(() => {
    checkAuthAndLoadProfile();
  }, []);

  const checkAuthAndLoadProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate('/auth');
      return;
    }
    await loadProfileData(user);
  };

  const loadProfileData = async (user: any) => {
    try {
      // Load profile
      const { data: profileData } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      setProfile({
        id: user.id,
        display_name: profileData?.display_name || user.user_metadata?.display_name || null,
        email: user.email || '',
        avatar_url: profileData?.avatar_url || null,
        education_level: profileData?.education_level || null,
        field_of_study: profileData?.field_of_study || null,
        institution: profileData?.institution || null,
        graduation_year: profileData?.graduation_year || null,
        created_at: profileData?.created_at || user.created_at
      });

      // Load badges
      const { data: badgesData } = await supabase
        .from('user_badges')
        .select('*')
        .eq('user_id', user.id)
        .order('earned_at', { ascending: false });

      setBadges(badgesData || []);

      // Load stats
      const { data: sessions } = await supabase
        .from('study_sessions')
        .select('duration_minutes')
        .eq('user_id', user.id)
        .not('completed_at', 'is', null);

      const { data: subjects } = await supabase
        .from('subjects')
        .select('id')
        .eq('user_id', user.id);

      // Get current streak using the database function
      const { data: streakData } = await supabase
        .rpc('get_user_study_streak', { user_uuid: user.id });

      const totalMinutes = sessions?.reduce((acc, session) => acc + session.duration_minutes, 0) || 0;
      const totalHours = totalMinutes / 60;

      setStats({
        totalHours: Math.round(totalHours * 10) / 10,
        totalSessions: sessions?.length || 0,
        currentStreak: streakData || 0,
        totalSubjects: subjects?.length || 0,
        joinDate: new Date(user.created_at).toLocaleDateString()
      });

    } catch (error) {
      console.error('Error loading profile:', error);
      toast({
        title: "Error",
        description: "Failed to load profile data.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/auth');
  };

  const handleProfileUpdate = () => {
    // Reload profile data after update
    checkAuthAndLoadProfile();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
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
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">Your Profile 👤</h1>
            <p className="text-gray-600 dark:text-gray-300">Track your achievements and progress</p>
          </div>
          <div className="flex gap-4">
            <Button onClick={() => navigate('/settings')} variant="outline">
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </Button>
            <Button onClick={() => navigate('/')} variant="outline">
              <Home className="w-4 h-4 mr-2" />
              Dashboard
            </Button>
            <Button 
              onClick={handleLogout} 
              className="bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 hover:text-red-800 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800 dark:hover:bg-red-900/30 dark:hover:text-red-200"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Profile Card */}
          <Card className="lg:col-span-1 bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-lg">
            <CardHeader className="text-center">
              <Avatar className="w-24 h-24 mx-auto mb-4">
                <AvatarImage src={profile?.avatar_url || undefined} />
                <AvatarFallback className="text-2xl">
                  {profile?.display_name?.charAt(0)?.toUpperCase() || 'S'}
                </AvatarFallback>
              </Avatar>
              <CardTitle className="text-2xl dark:text-white">{profile?.display_name || 'Student'}</CardTitle>
              <p className="text-gray-600 dark:text-gray-300">{profile?.email}</p>
              
              {/* Education Info */}
              {profile?.education_level && (
                <div className="mt-4 space-y-2 text-sm">
                  <div className="text-gray-600 dark:text-gray-300">
                    <strong>Education:</strong> {profile.education_level.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </div>
                  {profile.field_of_study && (
                    <div className="text-gray-600 dark:text-gray-300">
                      <strong>Field:</strong> {profile.field_of_study}
                    </div>
                  )}
                  {profile.institution && (
                    <div className="text-gray-600 dark:text-gray-300">
                      <strong>Institution:</strong> {profile.institution}
                    </div>
                  )}
                  {profile.graduation_year && (
                    <div className="text-gray-600 dark:text-gray-300">
                      <strong>Graduation:</strong> {profile.graduation_year}
                    </div>
                  )}
                </div>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                <Calendar className="w-4 h-4" />
                <span>Joined {stats.joinDate}</span>
              </div>
              <Button className="w-full" variant="outline" onClick={() => setEditModalOpen(true)}>
                <Edit className="w-4 h-4 mr-2" />
                Edit Profile
              </Button>
            </CardContent>
          </Card>

          {/* Stats Cards */}
          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-lg">
                <CardContent className="text-center py-6">
                  <Clock className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalHours}h</div>
                  <div className="text-sm text-gray-600 dark:text-gray-300">Total Study Time</div>
                </CardContent>
              </Card>

              <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-lg">
                <CardContent className="text-center py-6">
                  <Target className="w-8 h-8 text-green-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalSessions}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-300">Sessions</div>
                </CardContent>
              </Card>

              <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-lg">
                <CardContent className="text-center py-6">
                  <Trophy className="w-8 h-8 text-orange-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-gray-900 dark:text-white">{stats.currentStreak}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-300">Day Streak</div>
                </CardContent>
              </Card>

              <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-lg">
                <CardContent className="text-center py-6">
                  <User className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                  <div className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalSubjects}</div>
                  <div className="text-sm text-gray-600 dark:text-gray-300">Subjects</div>
                </CardContent>
              </Card>
            </div>

            {/* Achievements */}
            <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-yellow-600" />
                  Your Achievements
                </CardTitle>
              </CardHeader>
              <CardContent>
                {badges.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {badges.map((badge) => {
                      const badgeInfo = badgeDefinitions[badge.badge_type as keyof typeof badgeDefinitions];
                      if (!badgeInfo) return null;

                      return (
                        <div key={badge.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                          <div className="text-2xl">{badgeInfo.emoji}</div>
                          <div className="flex-1">
                            <div className="font-semibold text-gray-900">{badgeInfo.name}</div>
                            <div className="text-sm text-gray-600">{badgeInfo.description}</div>
                            <div className="text-xs text-gray-500 mt-1">
                              Earned {new Date(badge.earned_at).toLocaleDateString()}
                            </div>
                          </div>
                          <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                            Earned
                          </Badge>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Trophy className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">No badges yet</h3>
                    <p className="text-gray-500 mb-4">Start studying to earn your first achievement!</p>
                    <Button onClick={() => navigate('/timer')} className="bg-gradient-to-r from-blue-600 to-purple-600">
                      Start Studying
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Available Badges */}
            <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-lg">
              <CardHeader>
                <CardTitle>Available Badges</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.entries(badgeDefinitions).map(([type, info]) => {
                    const earned = badges.some(b => b.badge_type === type);
                    return (
                      <div 
                        key={type} 
                        className={`flex items-center gap-3 p-3 rounded-lg ${
                          earned ? 'bg-green-50 border border-green-200' : 'bg-gray-50'
                        }`}
                      >
                        <div className={`text-2xl ${earned ? '' : 'grayscale'}`}>
                          {info.emoji}
                        </div>
                        <div className="flex-1">
                          <div className={`font-semibold ${earned ? 'text-green-900' : 'text-gray-700'}`}>
                            {info.name}
                          </div>
                          <div className={`text-sm ${earned ? 'text-green-700' : 'text-gray-600'}`}>
                            {info.description}
                          </div>
                        </div>
                        <Badge variant={earned ? "default" : "secondary"} className={earned ? "bg-green-600" : ""}>
                          {earned ? 'Earned' : 'Locked'}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Edit Profile Modal */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="max-w-2xl">
          <ProfileEdit 
            onClose={() => setEditModalOpen(false)} 
            onUpdate={handleProfileUpdate}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Profile;
