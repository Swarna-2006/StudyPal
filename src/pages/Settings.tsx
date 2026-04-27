
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { useTheme } from '@/contexts/ThemeContext';
import { Home, Save, Settings as SettingsIcon, Moon, Sun } from 'lucide-react';

interface UserSettings {
  theme: string;
  notifications_enabled: boolean;
  weekly_goal_hours: number;
  pomodoro_work_minutes: number;
  pomodoro_short_break_minutes: number;
  pomodoro_long_break_minutes: number;
}

const Settings = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { theme, toggleTheme } = useTheme();
  const [settings, setSettings] = useState<UserSettings>({
    theme: 'light',
    notifications_enabled: true,
    weekly_goal_hours: 20,
    pomodoro_work_minutes: 25,
    pomodoro_short_break_minutes: 5,
    pomodoro_long_break_minutes: 15,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    checkAuthAndLoadSettings();
  }, []);

  const checkAuthAndLoadSettings = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate('/auth');
      return;
    }
    await loadSettings(user.id);
  };

  const loadSettings = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('user_settings')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) throw error;

      if (data) {
        setSettings({
          theme: data.theme || 'light',
          notifications_enabled: data.notifications_enabled ?? true,
          weekly_goal_hours: data.weekly_goal_hours || 20,
          pomodoro_work_minutes: data.pomodoro_work_minutes || 25,
          pomodoro_short_break_minutes: data.pomodoro_short_break_minutes || 5,
          pomodoro_long_break_minutes: data.pomodoro_long_break_minutes || 15,
        });
      }
    } catch (error) {
      console.error('Error loading settings:', error);
      toast({
        title: "Error",
        description: "Failed to load settings.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('user_settings')
        .update({
          notifications_enabled: settings.notifications_enabled,
          weekly_goal_hours: settings.weekly_goal_hours,
          pomodoro_work_minutes: settings.pomodoro_work_minutes,
          pomodoro_short_break_minutes: settings.pomodoro_short_break_minutes,
          pomodoro_long_break_minutes: settings.pomodoro_long_break_minutes,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id);

      if (error) throw error;

      toast({
        title: "Settings saved!",
        description: "Your preferences have been updated successfully.",
      });
    } catch (error) {
      console.error('Error saving settings:', error);
      toast({
        title: "Error",
        description: "Failed to save settings.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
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
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-3">
              <SettingsIcon className="h-10 w-10 text-blue-600" />
              Settings
            </h1>
            <p className="text-gray-600 dark:text-gray-300">Customize your study experience</p>
          </div>
          <Button onClick={() => navigate('/')} variant="outline">
            <Home className="w-4 h-4 mr-2" />
            Dashboard
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Theme Settings */}
          <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {theme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                Appearance
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label htmlFor="theme-toggle">Dark Mode</Label>
                <Switch
                  id="theme-toggle"
                  checked={theme === 'dark'}
                  onCheckedChange={toggleTheme}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="notifications">Enable Notifications</Label>
                <Switch
                  id="notifications"
                  checked={settings.notifications_enabled}
                  onCheckedChange={(checked) => 
                    setSettings(prev => ({ ...prev, notifications_enabled: checked }))
                  }
                />
              </div>
            </CardContent>
          </Card>

          {/* Study Goals */}
          <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-lg">
            <CardHeader>
              <CardTitle>Study Goals</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="weekly-goal">Weekly Goal (hours)</Label>
                <Input
                  id="weekly-goal"
                  type="number"
                  min="1"
                  max="168"
                  value={settings.weekly_goal_hours}
                  onChange={(e) => 
                    setSettings(prev => ({ ...prev, weekly_goal_hours: parseInt(e.target.value) || 20 }))
                  }
                />
              </div>
            </CardContent>
          </Card>

          {/* Pomodoro Timer Settings */}
          <Card className="lg:col-span-2 bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-lg">
            <CardHeader>
              <CardTitle>Pomodoro Timer Settings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="work-duration">Work Duration (minutes)</Label>
                  <Input
                    id="work-duration"
                    type="number"
                    min="1"
                    max="120"
                    value={settings.pomodoro_work_minutes}
                    onChange={(e) => 
                      setSettings(prev => ({ ...prev, pomodoro_work_minutes: parseInt(e.target.value) || 25 }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="short-break">Short Break (minutes)</Label>
                  <Input
                    id="short-break"
                    type="number"
                    min="1"
                    max="30"
                    value={settings.pomodoro_short_break_minutes}
                    onChange={(e) => 
                      setSettings(prev => ({ ...prev, pomodoro_short_break_minutes: parseInt(e.target.value) || 5 }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="long-break">Long Break (minutes)</Label>
                  <Input
                    id="long-break"
                    type="number"
                    min="1"
                    max="60"
                    value={settings.pomodoro_long_break_minutes}
                    onChange={(e) => 
                      setSettings(prev => ({ ...prev, pomodoro_long_break_minutes: parseInt(e.target.value) || 15 }))
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Save Button */}
        <div className="mt-8 text-center">
          <Button
            onClick={saveSettings}
            disabled={saving}
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 px-8"
          >
            <Save className="w-4 h-4 mr-2" />
            {saving ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Settings;
