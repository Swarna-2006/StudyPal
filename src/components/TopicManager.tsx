
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Plus, Edit, Trash2, Target } from 'lucide-react';

interface Topic {
  id: string;
  name: string;
  target_hours: number;
  completed_hours: number;
  is_completed: boolean;
}

interface TopicManagerProps {
  subjectId: string;
  subjectName: string;
  subjectColor: string;
  onTopicsUpdate?: () => void;
}

const TopicManager = ({ subjectId, subjectName, subjectColor, onTopicsUpdate }: TopicManagerProps) => {
  const { toast } = useToast();
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    target_hours: 1,
  });

  useEffect(() => {
    loadTopics();
  }, [subjectId]);

  const loadTopics = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('topics')
        .select('*')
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
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast({
        title: "Name required",
        description: "Please enter a topic name.",
        variant: "destructive",
      });
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      if (editingTopic) {
        const { error } = await supabase
          .from('topics')
          .update({
            name: formData.name,
            target_hours: formData.target_hours,
          })
          .eq('id', editingTopic.id);

        if (error) throw error;

        toast({
          title: "Topic updated! 📝",
          description: "Your topic has been updated successfully.",
        });
      } else {
        const { error } = await supabase
          .from('topics')
          .insert({
            user_id: user.id,
            subject_id: subjectId,
            name: formData.name,
            target_hours: formData.target_hours,
          });

        if (error) throw error;

        toast({
          title: "Topic created! 📝",
          description: "Your new topic has been added.",
        });
      }

      setIsDialogOpen(false);
      setEditingTopic(null);
      resetForm();
      await loadTopics();
      onTopicsUpdate?.();
    } catch (error) {
      console.error('Error saving topic:', error);
      toast({
        title: "Error",
        description: "Failed to save topic.",
        variant: "destructive",
      });
    }
  };

  const handleEdit = (topic: Topic) => {
    setEditingTopic(topic);
    setFormData({
      name: topic.name,
      target_hours: topic.target_hours,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (topicId: string) => {
    if (!confirm('Are you sure you want to delete this topic? This will also delete all associated study sessions.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('topics')
        .delete()
        .eq('id', topicId);

      if (error) throw error;

      toast({
        title: "Topic deleted! 🗑️",
        description: "Topic and all related data have been removed.",
      });

      await loadTopics();
      onTopicsUpdate?.();
    } catch (error) {
      console.error('Error deleting topic:', error);
      toast({
        title: "Error",
        description: "Failed to delete topic.",
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      target_hours: 1,
    });
    setEditingTopic(null);
  };

  if (loading) {
    return <div className="animate-pulse h-20 bg-gray-200 rounded"></div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div 
            className="w-4 h-4 rounded-full" 
            style={{ backgroundColor: subjectColor }}
          />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            {subjectName} - Topics
          </h3>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) resetForm();
        }}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-2" />
              Add Topic
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingTopic ? 'Edit Topic' : 'Add New Topic'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="topic-name">Topic Name</Label>
                <Input
                  id="topic-name"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  placeholder="e.g., Calculus, World War II, Chemical Bonds"
                  required
                />
              </div>
              
              <div>
                <Label htmlFor="target-hours">Target Hours</Label>
                <Input
                  id="target-hours"
                  type="number"
                  min="1"
                  value={formData.target_hours}
                  onChange={(e) => setFormData({...formData, target_hours: parseInt(e.target.value) || 1})}
                />
              </div>
              
              <div className="flex gap-2 pt-4">
                <Button type="submit" className="flex-1">
                  {editingTopic ? 'Update Topic' : 'Create Topic'}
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

      {topics.length > 0 ? (
        <div className="grid gap-3">
          {topics.map((topic) => (
            <div key={topic.id} className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h4 className="font-medium text-gray-900 dark:text-gray-100 mb-1">
                    {topic.name}
                  </h4>
                  <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                    <Target className="w-4 h-4" />
                    <span>{topic.completed_hours}h / {topic.target_hours}h</span>
                    {topic.is_completed && (
                      <span className="text-green-600 dark:text-green-400 font-medium">✓ Completed</span>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    onClick={() => handleEdit(topic)}
                    variant="ghost"
                    size="sm"
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    onClick={() => handleDelete(topic.id)}
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:text-red-800"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          <p className="mb-2">No topics yet for this subject.</p>
          <p className="text-sm">Add topics to track your study progress more precisely!</p>
        </div>
      )}
    </div>
  );
};

export default TopicManager;
