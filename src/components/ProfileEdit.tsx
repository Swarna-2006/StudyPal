
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Save, User } from 'lucide-react';

interface ProfileData {
  display_name: string;
  education_level: string;
  field_of_study: string;
  institution: string;
  graduation_year: number | null;
}

interface ProfileEditProps {
  onClose: () => void;
  onUpdate: () => void;
}

const ProfileEdit: React.FC<ProfileEditProps> = ({ onClose, onUpdate }) => {
  const { toast } = useToast();
  const [profile, setProfile] = useState<ProfileData>({
    display_name: '',
    education_level: '',
    field_of_study: '',
    institution: '',
    graduation_year: null,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') throw error;

      if (data) {
        setProfile({
          display_name: data.display_name || '',
          education_level: data.education_level || '',
          field_of_study: data.field_of_study || '',
          institution: data.institution || '',
          graduation_year: data.graduation_year,
        });
      }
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

  const saveProfile = async () => {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('user_profiles')
        .upsert({
          id: user.id,
          display_name: profile.display_name,
          education_level: profile.education_level,
          field_of_study: profile.field_of_study,
          institution: profile.institution,
          graduation_year: profile.graduation_year,
          updated_at: new Date().toISOString()
        });

      if (error) throw error;

      toast({
        title: "Profile updated!",
        description: "Your profile has been saved successfully.",
      });
      
      onUpdate();
      onClose();
    } catch (error) {
      console.error('Error saving profile:', error);
      toast({
        title: "Error",
        description: "Failed to save profile.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="w-5 h-5" />
          Edit Profile
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="display_name">Display Name</Label>
          <Input
            id="display_name"
            value={profile.display_name}
            onChange={(e) => setProfile(prev => ({ ...prev, display_name: e.target.value }))}
            placeholder="Enter your display name"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="education_level">Education Level</Label>
          <Select 
            value={profile.education_level} 
            onValueChange={(value) => setProfile(prev => ({ ...prev, education_level: value }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select your education level" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="high_school">High School</SelectItem>
              <SelectItem value="associate">Associate's Degree</SelectItem>
              <SelectItem value="bachelor">Bachelor's Degree</SelectItem>
              <SelectItem value="master">Master's Degree</SelectItem>
              <SelectItem value="doctorate">Doctorate</SelectItem>
              <SelectItem value="professional">Professional Degree</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="field_of_study">Field of Study</Label>
          <Input
            id="field_of_study"
            value={profile.field_of_study}
            onChange={(e) => setProfile(prev => ({ ...prev, field_of_study: e.target.value }))}
            placeholder="e.g. Computer Science, Biology, etc."
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="institution">Institution</Label>
          <Input
            id="institution"
            value={profile.institution}
            onChange={(e) => setProfile(prev => ({ ...prev, institution: e.target.value }))}
            placeholder="Name of your school/university"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="graduation_year">Graduation Year</Label>
          <Input
            id="graduation_year"
            type="number"
            min="1950"
            max="2050"
            value={profile.graduation_year || ''}
            onChange={(e) => setProfile(prev => ({ 
              ...prev, 
              graduation_year: e.target.value ? parseInt(e.target.value) : null 
            }))}
            placeholder="e.g. 2024"
          />
        </div>

        <div className="flex gap-4 pt-4">
          <Button 
            onClick={saveProfile} 
            disabled={saving}
            className="flex-1"
          >
            <Save className="w-4 h-4 mr-2" />
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
          <Button 
            onClick={onClose} 
            variant="outline"
            className="flex-1"
          >
            Cancel
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default ProfileEdit;
