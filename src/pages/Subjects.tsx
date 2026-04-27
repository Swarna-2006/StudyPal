
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Plus, Edit, Trash2, ArrowLeft, BookOpen, ChevronDown, ChevronRight } from 'lucide-react';
import TopicManager from '@/components/TopicManager';

interface Subject {
  id: string;
  name: string;
  color: string;
  weekly_target_hours: number;
  monthly_target_hours: number;
}

const colorOptions = [
  '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6',
  '#EC4899', '#06B6D4', '#84CC16', '#F97316', '#6366F1'
];

const Subjects = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [expandedSubjects, setExpandedSubjects] = useState<Set<string>>(new Set());
  const [formData, setFormData] = useState({
    name: '',
    color: '#3B82F6',
    weekly_target_hours: 10,
    monthly_target_hours: 40,
  });

  useEffect(() => {
    checkAuthAndLoadSubjects();
  }, []);

  const checkAuthAndLoadSubjects = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate('/auth');
      return;
    }
    await loadSubjects(user.id);
  };

  const loadSubjects = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('subjects')
        .select('*')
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
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast({
        title: "Name required",
        description: "Please enter a subject name.",
        variant: "destructive",
      });
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if (editingSubject) {
        const { error } = await supabase
          .from('subjects')
          .update({
            name: formData.name,
            color: formData.color,
            weekly_target_hours: formData.weekly_target_hours,
            monthly_target_hours: formData.monthly_target_hours,
          })
          .eq('id', editingSubject.id);

        if (error) throw error;

        toast({
          title: "Subject updated! 📚",
          description: "Your subject has been updated successfully.",
        });
      } else {
        const { error } = await supabase
          .from('subjects')
          .insert({
            user_id: user.id,
            name: formData.name,
            color: formData.color,
            weekly_target_hours: formData.weekly_target_hours,
            monthly_target_hours: formData.monthly_target_hours,
          });

        if (error) throw error;

        toast({
          title: "Subject created! 📚",
          description: "Your new subject has been added.",
        });
      }

      setIsDialogOpen(false);
      setEditingSubject(null);
      resetForm();
      await loadSubjects(user.id);
    } catch (error) {
      console.error('Error saving subject:', error);
      toast({
        title: "Error",
        description: "Failed to save subject.",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (subject: Subject) => {
    setEditingSubject(subject);
    setFormData({
      name: subject.name,
      color: subject.color,
      weekly_target_hours: subject.weekly_target_hours,
      monthly_target_hours: subject.monthly_target_hours || 40,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (subjectId: string) => {
    if (!confirm('Are you sure you want to delete this subject? This will also delete all associated study sessions and topics.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('subjects')
        .delete()
        .eq('id', subjectId);

      if (error) throw error;

      toast({
        title: "Subject deleted! 🗑️",
        description: "Subject and all related data have been removed.",
      });

      const { data: { user } } = await supabase.auth.getUser();
      if (user) await loadSubjects(user.id);
    } catch (error) {
      console.error('Error deleting subject:', error);
      toast({
        title: "Error",
        description: "Failed to delete subject.",
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      color: '#3B82F6',
      weekly_target_hours: 10,
      monthly_target_hours: 40,
    });
    setEditingSubject(null);
  };

  const toggleSubjectExpansion = (subjectId: string) => {
    const newExpanded = new Set(expandedSubjects);
    if (newExpanded.has(subjectId)) {
      newExpanded.delete(subjectId);
    } else {
      newExpanded.add(subjectId);
    }
    setExpandedSubjects(newExpanded);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-700">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-700">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header Section */}
        <div className="mb-8">
          <div className="mb-6">
            <Button 
              onClick={() => navigate('/')} 
              variant="outline" 
              size="sm" 
              className="flex items-center gap-2 bg-white/80 dark:bg-gray-800/80 hover:bg-white dark:hover:bg-gray-800 border-gray-200 dark:border-gray-700"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Button>
          </div>
          
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-100 mb-2">
              Manage Subjects & Topics 📚
            </h1>
            <p className="text-lg text-gray-600 dark:text-gray-300">
              Organize your study subjects and track topic-specific progress
            </p>
          </div>
        </div>

        {/* Main Content Card */}
        <Card className="bg-white/90 dark:bg-gray-800/90 backdrop-blur border-0 shadow-xl mb-8">
          <CardHeader className="text-center">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-gray-900 dark:text-gray-100 text-2xl">
                <BookOpen className="w-6 h-6" />
                Your Subjects
              </CardTitle>
              <Dialog open={isDialogOpen} onOpenChange={(open) => {
                setIsDialogOpen(open);
                if (!open) resetForm();
              }}>
                <DialogTrigger asChild>
                  <Button className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Subject
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
                  <DialogHeader>
                    <DialogTitle className="text-gray-900 dark:text-gray-100">
                      {editingSubject ? 'Edit Subject' : 'Add New Subject'}
                    </DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <Label htmlFor="name" className="text-gray-700 dark:text-gray-300">Subject Name</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                        placeholder="e.g., Mathematics, Physics, History"
                        required
                        className="bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 border-gray-300 dark:border-gray-600"
                      />
                    </div>
                    
                    <div>
                      <Label className="text-gray-700 dark:text-gray-300">Color</Label>
                      <div className="flex gap-2 mt-2 flex-wrap">
                        {colorOptions.map((color) => (
                          <button
                            key={color}
                            type="button"
                            className={`w-8 h-8 rounded-full border-2 transition-all ${
                              formData.color === color 
                                ? 'border-gray-600 dark:border-gray-300 scale-110' 
                                : 'border-gray-200 dark:border-gray-600 hover:scale-105'
                            }`}
                            style={{ backgroundColor: color }}
                            onClick={() => setFormData({...formData, color})}
                          />
                        ))}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="weekly-target" className="text-gray-700 dark:text-gray-300">Weekly Target (hours)</Label>
                        <Input
                          id="weekly-target"
                          type="number"
                          min="1"
                          value={formData.weekly_target_hours}
                          onChange={(e) => setFormData({...formData, weekly_target_hours: parseInt(e.target.value) || 1})}
                          className="bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 border-gray-300 dark:border-gray-600"
                        />
                      </div>
                      <div>
                        <Label htmlFor="monthly-target" className="text-gray-700 dark:text-gray-300">Monthly Target (hours)</Label>
                        <Input
                          id="monthly-target"
                          type="number"
                          min="1"
                          value={formData.monthly_target_hours}
                          onChange={(e) => setFormData({...formData, monthly_target_hours: parseInt(e.target.value) || 1})}
                          className="bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 border-gray-300 dark:border-gray-600"
                        />
                      </div>
                    </div>
                    
                    <div className="flex gap-2 pt-4">
                      <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600">
                        {editingSubject ? 'Update Subject' : 'Create Subject'}
                      </Button>
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => setIsDialogOpen(false)}
                        className="border-gray-300 dark:border-gray-600"
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>

          <CardContent className="p-6">
            {subjects.length > 0 ? (
              <div className="grid gap-4">
                {subjects.map((subject) => (
                  <Card key={subject.id} className="bg-gray-50/80 dark:bg-gray-700/50 backdrop-blur border border-gray-200 dark:border-gray-600 shadow-md hover:shadow-lg transition-all duration-300">
                    <CardContent className="p-6">
                      <div className="space-y-4">
                        {/* Subject Header */}
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-4 flex-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleSubjectExpansion(subject.id)}
                              className="p-1 h-auto hover:bg-gray-100 dark:hover:bg-gray-600"
                            >
                              {expandedSubjects.has(subject.id) ? (
                                <ChevronDown className="w-5 h-5" />
                              ) : (
                                <ChevronRight className="w-5 h-5" />
                              )}
                            </Button>
                            <div 
                              className="w-5 h-5 rounded-full flex-shrink-0" 
                              style={{ backgroundColor: subject.color }}
                            />
                            <div className="flex-1">
                              <h3 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-2">
                                {subject.name}
                              </h3>
                              <div className="flex gap-6 text-sm text-gray-600 dark:text-gray-300">
                                <span className="flex items-center gap-1">
                                  <strong>Weekly:</strong> {subject.weekly_target_hours}h
                                </span>
                                <span className="flex items-center gap-1">
                                  <strong>Monthly:</strong> {subject.monthly_target_hours || 40}h
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-2 ml-4">
                            <Button
                              onClick={() => handleEdit(subject)}
                              variant="ghost"
                              size="sm"
                              className="hover:bg-gray-100 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              onClick={() => handleDelete(subject.id)}
                              variant="ghost"
                              size="sm"
                              className="text-red-600 hover:text-red-800 hover:bg-red-50 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-900/20"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>

                        {/* Expandable Topics Section */}
                        {expandedSubjects.has(subject.id) && (
                          <div className="border-t border-gray-200 dark:border-gray-600 pt-6 mt-4">
                            <TopicManager
                              subjectId={subject.id}
                              subjectName={subject.name}
                              subjectColor={subject.color}
                              onTopicsUpdate={() => {
                                // Refresh subjects if needed
                                console.log('Topics updated for subject:', subject.name);
                              }}
                            />
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <BookOpen className="h-16 w-16 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  No subjects yet
                </h3>
                <p className="text-gray-500 dark:text-gray-400 mb-6">
                  Create your first subject to start organizing your studies!
                </p>
                <Button 
                  onClick={() => setIsDialogOpen(true)}
                  className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Your First Subject
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Subjects;
