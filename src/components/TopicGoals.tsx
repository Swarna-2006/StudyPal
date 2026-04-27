
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { Plus, Edit, Trash2, Target, Calendar } from 'lucide-react';

interface Subject {
  id: string;
  name: string;
  color: string;
}

interface TopicGoal {
  id: string;
  title: string;
  description: string | null;
  subject_id: string;
  target_hours: number;
  completed_hours: number;
  deadline: string | null;
  is_completed: boolean;
  created_at: string;
}

interface TopicGoalWithSubject extends TopicGoal {
  subject_name: string;
  subject_color: string;
}

const TopicGoals = () => {
  const { toast } = useToast();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topicGoals, setTopicGoals] = useState<TopicGoalWithSubject[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<TopicGoal | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    subject_id: '',
    target_hours: 5,
    deadline: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Load subjects
      const { data: subjectsData } = await supabase
        .from('subjects')
        .select('id, name, color')
        .eq('user_id', user.id)
        .order('name');

      setSubjects(subjectsData || []);

      // Load topic goals with subject information
      const { data: goalsData } = await supabase
        .from('topic_goals')
        .select(`
          *,
          subjects!inner(name, color)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      const goalsWithSubjects = goalsData?.map(goal => ({
        ...goal,
        subject_name: goal.subjects.name,
        subject_color: goal.subjects.color
      })) || [];

      setTopicGoals(goalsWithSubjects);
    } catch (error) {
      console.error('Error loading data:', error);
      toast({
        title: "Error",
        description: "Failed to load topic goals.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim() || !formData.subject_id) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if (editingGoal) {
        // Update existing goal
        const { error } = await supabase
          .from('topic_goals')
          .update({
            title: formData.title,
            description: formData.description || null,
            subject_id: formData.subject_id,
            target_hours: formData.target_hours,
            deadline: formData.deadline || null,
          })
          .eq('id', editingGoal.id);

        if (error) throw error;

        toast({
          title: "Goal updated! 🎯",
          description: "Your topic goal has been updated successfully.",
        });
      } else {
        // Create new goal
        const { error } = await supabase
          .from('topic_goals')
          .insert({
            user_id: user.id,
            title: formData.title,
            description: formData.description || null,
            subject_id: formData.subject_id,
            target_hours: formData.target_hours,
            deadline: formData.deadline || null,
          });

        if (error) throw error;

        toast({
          title: "Goal created! 🎯",
          description: "Your new topic goal has been added.",
        });
      }

      setIsDialogOpen(false);
      setEditingGoal(null);
      resetForm();
      await loadData();
    } catch (error) {
      console.error('Error saving goal:', error);
      toast({
        title: "Error",
        description: "Failed to save topic goal.",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (goal: TopicGoal) => {
    setEditingGoal(goal);
    setFormData({
      title: goal.title,
      description: goal.description || '',
      subject_id: goal.subject_id,
      target_hours: goal.target_hours,
      deadline: goal.deadline || '',
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (goalId: string) => {
    if (!confirm('Are you sure you want to delete this topic goal?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('topic_goals')
        .delete()
        .eq('id', goalId);

      if (error) throw error;

      toast({
        title: "Goal deleted! 🗑️",
        description: "Topic goal has been removed.",
      });

      await loadData();
    } catch (error) {
      console.error('Error deleting goal:', error);
      toast({
        title: "Error",
        description: "Failed to delete topic goal.",
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      subject_id: '',
      target_hours: 5,
      deadline: '',
    });
    setEditingGoal(null);
  };

  const formatProgress = (completed: number, target: number) => {
    const completedHours = Math.floor(completed);
    const completedMinutes = Math.round((completed - completedHours) * 60);
    const targetHours = Math.floor(target);
    
    return `${completedHours}h ${completedMinutes}m / ${targetHours}h`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Add New Goal */}
      <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-xl">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 dark:text-gray-100">
              <Target className="w-5 h-5" />
              Topic Goals
            </CardTitle>
            <Dialog open={isDialogOpen} onOpenChange={(open) => {
              setIsDialogOpen(open);
              if (!open) resetForm();
            }}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Topic Goal
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md bg-white dark:bg-gray-800">
                <DialogHeader>
                  <DialogTitle className="dark:text-gray-100">
                    {editingGoal ? 'Edit Topic Goal' : 'Add New Topic Goal'}
                  </DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="title" className="dark:text-gray-300">Goal Title</Label>
                    <Input
                      id="title"
                      value={formData.title}
                      onChange={(e) => setFormData({...formData, title: e.target.value})}
                      placeholder="e.g., Master Linear Algebra"
                      required
                      className="bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="description" className="dark:text-gray-300">Description (Optional)</Label>
                    <Textarea
                      id="description"
                      value={formData.description}
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                      placeholder="Additional details about your goal..."
                      className="bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="subject" className="dark:text-gray-300">Subject</Label>
                      <Select value={formData.subject_id} onValueChange={(value) => setFormData({...formData, subject_id: value})} required>
                        <SelectTrigger className="bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100">
                          <SelectValue placeholder="Select subject" />
                        </SelectTrigger>
                        <SelectContent className="bg-white dark:bg-gray-800">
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
                    
                    <div>
                      <Label htmlFor="target-hours" className="dark:text-gray-300">Target Hours</Label>
                      <Input
                        id="target-hours"
                        type="number"
                        min="1"
                        value={formData.target_hours}
                        onChange={(e) => setFormData({...formData, target_hours: parseInt(e.target.value) || 1})}
                        required
                        className="bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="deadline" className="dark:text-gray-300">Deadline (Optional)</Label>
                    <Input
                      id="deadline"
                      type="date"
                      value={formData.deadline}
                      onChange={(e) => setFormData({...formData, deadline: e.target.value})}
                      className="bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    />
                  </div>
                  
                  <div className="flex gap-2 pt-4">
                    <Button type="submit" className="flex-1">
                      {editingGoal ? 'Update Goal' : 'Create Goal'}
                    </Button>
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => setIsDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
      </Card>

      {/* Existing Goals */}
      {topicGoals.length > 0 ? (
        <div className="grid gap-4">
          {topicGoals.map((goal) => (
            <Card key={goal.id} className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-lg">
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div 
                        className="w-3 h-3 rounded-full" 
                        style={{ backgroundColor: goal.subject_color }}
                      />
                      <h3 className="font-semibold text-gray-900 dark:text-gray-100">{goal.title}</h3>
                      <span className="text-sm text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                        {goal.subject_name}
                      </span>
                    </div>
                    {goal.description && (
                      <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">{goal.description}</p>
                    )}
                    <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                      {goal.deadline && (
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          Due: {new Date(goal.deadline).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1 ml-4">
                    <Button
                      onClick={() => handleEdit(goal)}
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      <Edit className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                    </Button>
                    <Button
                      onClick={() => handleDelete(goal.id)}
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-red-600 hover:text-red-800 hover:bg-red-50 dark:text-red-400 dark:hover:text-red-300 dark:hover:bg-red-900/20"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-300">Progress</span>
                    <span className="text-gray-600 dark:text-gray-300">
                      {formatProgress(goal.completed_hours, goal.target_hours)}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full transition-all duration-300 ${
                        goal.is_completed ? 'bg-green-500' : 'bg-blue-500'
                      }`}
                      style={{ 
                        width: `${Math.min((goal.completed_hours / goal.target_hours) * 100, 100)}%` 
                      }}
                    />
                  </div>
                  {goal.is_completed && (
                    <p className="text-green-600 dark:text-green-400 text-sm font-medium">✅ Completed!</p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-lg text-center py-12">
          <CardContent>
            <Target className="h-16 w-16 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-300 mb-2">No topic goals yet</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6">Create your first topic goal to track specific learning objectives!</p>
            <Button onClick={() => setIsDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Your First Topic Goal
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default TopicGoals;
