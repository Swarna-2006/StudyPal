
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useToast } from '@/hooks/use-toast';
import { ArrowLeft, Target, Calendar, Plus, Trash2 } from 'lucide-react';
import TopicGoals from '@/components/TopicGoals';

interface Subject {
  id: string;
  name: string;
  color: string;
  weekly_target_hours: number;
  monthly_target_hours: number;
}

interface MonthlyTask {
  id: string;
  title: string;
  description: string | null;
  subject_id: string | null;
  target_hours: number;
  completed_hours: number;
  is_completed: boolean;
  due_date: string | null;
}

const Targets = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [monthlyTasks, setMonthlyTasks] = useState<MonthlyTask[]>([]);
  const [targetType, setTargetType] = useState<'weekly' | 'monthly'>('weekly');
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    subject_id: '',
    target_hours: 1,
    due_date: '',
  });

  useEffect(() => {
    checkAuthAndLoadData();
  }, []);

  const checkAuthAndLoadData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      navigate('/auth');
      return;
    }
    await Promise.all([
      loadSubjects(user.id),
      loadMonthlyTasks(user.id)
    ]);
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
    }
  };

  const loadMonthlyTasks = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('monthly_tasks')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMonthlyTasks(data || []);
    } catch (error) {
      console.error('Error loading monthly tasks:', error);
      toast({
        title: "Error",
        description: "Failed to load monthly tasks.",
        variant: "destructive",
      });
    }
  };

  const updateSubjectTarget = async (subjectId: string, targetHours: number, isWeekly: boolean) => {
    try {
      const updateData = isWeekly 
        ? { weekly_target_hours: targetHours }
        : { monthly_target_hours: targetHours };

      const { error } = await supabase
        .from('subjects')
        .update(updateData)
        .eq('id', subjectId);

      if (error) throw error;

      setSubjects(prev => prev.map(subject => 
        subject.id === subjectId 
          ? { 
              ...subject, 
              ...(isWeekly 
                ? { weekly_target_hours: targetHours }
                : { monthly_target_hours: targetHours }
              )
            }
          : subject
      ));

      toast({
        title: "Target updated! 🎯",
        description: `${isWeekly ? 'Weekly' : 'Monthly'} target has been saved.`,
      });
    } catch (error) {
      console.error('Error updating subject target:', error);
      toast({
        title: "Error",
        description: "Failed to update target.",
        variant: "destructive",
      });
    }
  };

  const createMonthlyTask = async () => {
    if (!newTask.title.trim()) {
      toast({
        title: "Title required",
        description: "Please enter a task title.",
        variant: "destructive",
      });
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('monthly_tasks')
        .insert({
          user_id: user.id,
          title: newTask.title,
          description: newTask.description || null,
          subject_id: newTask.subject_id || null,
          target_hours: newTask.target_hours,
          due_date: newTask.due_date || null,
        });

      if (error) throw error;

      setNewTask({
        title: '',
        description: '',
        subject_id: '',
        target_hours: 1,
        due_date: '',
      });

      await loadMonthlyTasks(user.id);

      toast({
        title: "Task created! 📝",
        description: "Your monthly task has been added.",
      });
    } catch (error) {
      console.error('Error creating monthly task:', error);
      toast({
        title: "Error",
        description: "Failed to create task.",
        variant: "destructive",
      });
    }
  };

  const deleteMonthlyTask = async (taskId: string) => {
    try {
      const { error } = await supabase
        .from('monthly_tasks')
        .delete()
        .eq('id', taskId);

      if (error) throw error;

      setMonthlyTasks(prev => prev.filter(task => task.id !== taskId));

      toast({
        title: "Task deleted! 🗑️",
        description: "Monthly task has been removed.",
      });
    } catch (error) {
      console.error('Error deleting monthly task:', error);
      toast({
        title: "Error",
        description: "Failed to delete task.",
        variant: "destructive",
      });
    }
  };

  const getSubjectName = (subjectId: string | null) => {
    if (!subjectId) return 'General';
    return subjects.find(s => s.id === subjectId)?.name || 'Unknown';
  };

  const formatProgress = (completed: number, target: number) => {
    const completedHours = Math.floor(completed);
    const completedMinutes = Math.round((completed - completedHours) * 60);
    const targetHours = Math.floor(target);
    const targetMinutes = Math.round((target - targetHours) * 60);
    
    return `${completedHours}h ${completedMinutes}m / ${targetHours}h ${targetMinutes}m`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-700 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button onClick={() => navigate('/')} variant="outline" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-100">Study Targets 🎯</h1>
            <p className="text-gray-600 dark:text-gray-300">Set and track your study goals</p>
          </div>
        </div>

        <Tabs defaultValue="subjects" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="subjects">Subject Targets</TabsTrigger>
            <TabsTrigger value="tasks">Monthly Tasks</TabsTrigger>
            <TabsTrigger value="topics">Topic Goals</TabsTrigger>
          </TabsList>

          {/* Subject Targets */}
          <TabsContent value="subjects">
            <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 dark:text-gray-100">
                  <Target className="w-5 h-5" />
                  Subject Study Targets
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Label className="text-gray-600 dark:text-gray-300">Target Type:</Label>
                  <ToggleGroup type="single" value={targetType} onValueChange={(value) => setTargetType(value as 'weekly' | 'monthly')}>
                    <ToggleGroupItem value="weekly">Weekly</ToggleGroupItem>
                    <ToggleGroupItem value="monthly">Monthly</ToggleGroupItem>
                  </ToggleGroup>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {subjects.map((subject) => (
                  <div key={subject.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-4 h-4 rounded-full" 
                        style={{ backgroundColor: subject.color }}
                      />
                      <span className="font-medium text-gray-900 dark:text-gray-100">{subject.name}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Input
                        type="number"
                        min="1"
                        max="168"
                        value={targetType === 'weekly' ? subject.weekly_target_hours : subject.monthly_target_hours}
                        onChange={(e) => updateSubjectTarget(subject.id, parseInt(e.target.value) || 1, targetType === 'weekly')}
                        className="w-20"
                      />
                      <span className="text-sm text-gray-600 dark:text-gray-300">hours</span>
                    </div>
                  </div>
                ))}
                {subjects.length === 0 && (
                  <div className="text-center py-8">
                    <p className="text-gray-500 dark:text-gray-400">No subjects found. Add subjects first to set targets.</p>
                    <Button onClick={() => navigate('/subjects')} className="mt-4">
                      Add Subjects
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Monthly Tasks */}
          <TabsContent value="tasks">
            <div className="space-y-6">
              {/* Add New Task */}
              <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-xl">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 dark:text-gray-100">
                    <Plus className="w-5 h-5" />
                    Add Monthly Task
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="title" className="dark:text-gray-300">Task Title</Label>
                    <Input
                      id="title"
                      value={newTask.title}
                      onChange={(e) => setNewTask({...newTask, title: e.target.value})}
                      placeholder="e.g., Complete Calculus Chapter 5"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="description" className="dark:text-gray-300">Description (Optional)</Label>
                    <Textarea
                      id="description"
                      value={newTask.description}
                      onChange={(e) => setNewTask({...newTask, description: e.target.value})}
                      placeholder="Additional details about the task..."
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="subject" className="dark:text-gray-300">Subject (Optional)</Label>
                      <Select value={newTask.subject_id} onValueChange={(value) => setNewTask({...newTask, subject_id: value})}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select subject" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="">General</SelectItem>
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
                        value={newTask.target_hours}
                        onChange={(e) => setNewTask({...newTask, target_hours: parseInt(e.target.value) || 1})}
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="due-date" className="dark:text-gray-300">Due Date (Optional)</Label>
                      <Input
                        id="due-date"
                        type="date"
                        value={newTask.due_date}
                        onChange={(e) => setNewTask({...newTask, due_date: e.target.value})}
                      />
                    </div>
                  </div>
                  
                  <Button onClick={createMonthlyTask} className="w-full">
                    Create Task
                  </Button>
                </CardContent>
              </Card>

              {/* Existing Tasks */}
              <Card className="bg-white/80 dark:bg-gray-800/80 backdrop-blur border-0 shadow-xl">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 dark:text-gray-100">
                    <Calendar className="w-5 h-5" />
                    Your Monthly Tasks
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {monthlyTasks.length > 0 ? (
                    <div className="space-y-4">
                      {monthlyTasks.map((task) => (
                        <div key={task.id} className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <h3 className="font-semibold text-gray-900 dark:text-gray-100">{task.title}</h3>
                              {task.description && (
                                <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">{task.description}</p>
                              )}
                              <div className="flex items-center gap-4 mt-2 text-sm text-gray-500 dark:text-gray-400">
                                <span>Subject: {getSubjectName(task.subject_id)}</span>
                                {task.due_date && <span>Due: {new Date(task.due_date).toLocaleDateString()}</span>}
                              </div>
                            </div>
                            <Button
                              onClick={() => deleteMonthlyTask(task.id)}
                              variant="ghost"
                              size="sm"
                              className="text-red-600 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                          
                          <div className="mt-3">
                            <div className="flex justify-between text-sm mb-1">
                              <span className="text-gray-600 dark:text-gray-300">Progress</span>
                              <span className="text-gray-600 dark:text-gray-300">
                                {formatProgress(task.completed_hours, task.target_hours)}
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                              <div 
                                className={`h-2 rounded-full transition-all duration-300 ${
                                  task.is_completed ? 'bg-green-500' : 'bg-blue-500'
                                }`}
                                style={{ 
                                  width: `${Math.min((task.completed_hours / task.target_hours) * 100, 100)}%` 
                                }}
                              />
                            </div>
                            {task.is_completed && (
                              <p className="text-green-600 dark:text-green-400 text-sm mt-2 font-medium">✅ Completed!</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <p className="text-gray-500 dark:text-gray-400">No monthly tasks yet. Create your first task above!</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Topic Goals */}
          <TabsContent value="topics">
            <TopicGoals />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default Targets;
