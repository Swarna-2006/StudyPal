export interface Database {
  public: {
    Tables: {
      subjects: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          color: string;
          weekly_target_hours: number;
          monthly_target_hours: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          color?: string;
          weekly_target_hours?: number;
          monthly_target_hours?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          color?: string;
          weekly_target_hours?: number;
          monthly_target_hours?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      topics: {
        Row: {
          id: string;
          user_id: string;
          subject_id: string;
          name: string;
          target_hours: number;
          completed_hours: number;
          is_completed: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          subject_id: string;
          name: string;
          target_hours?: number;
          completed_hours?: number;
          is_completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          subject_id?: string;
          name?: string;
          target_hours?: number;
          completed_hours?: number;
          is_completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      study_sessions: {
        Row: {
          id: string;
          user_id: string;
          subject_id: string;
          topic_id: string | null;
          duration_minutes: number;
          session_type: string;
          started_at: string;
          completed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          subject_id: string;
          topic_id?: string | null;
          duration_minutes: number;
          session_type?: string;
          started_at?: string;
          completed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          subject_id?: string;
          topic_id?: string | null;
          duration_minutes?: number;
          session_type?: string;
          started_at?: string;
          completed_at?: string | null;
          created_at?: string;
        };
      };
      user_profiles: {
        Row: {
          id: string;
          display_name: string | null;
          avatar_url: string | null;
          education_level: string | null;
          field_of_study: string | null;
          institution: string | null;
          graduation_year: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          avatar_url?: string | null;
          education_level?: string | null;
          field_of_study?: string | null;
          institution?: string | null;
          graduation_year?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string | null;
          avatar_url?: string | null;
          education_level?: string | null;
          field_of_study?: string | null;
          institution?: string | null;
          graduation_year?: number | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      user_settings: {
        Row: {
          id: string;
          theme: string | null;
          notifications_enabled: boolean | null;
          weekly_goal_hours: number | null;
          pomodoro_work_minutes: number | null;
          pomodoro_short_break_minutes: number | null;
          pomodoro_long_break_minutes: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          theme?: string | null;
          notifications_enabled?: boolean | null;
          weekly_goal_hours?: number | null;
          pomodoro_work_minutes?: number | null;
          pomodoro_short_break_minutes?: number | null;
          pomodoro_long_break_minutes?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          theme?: string | null;
          notifications_enabled?: boolean | null;
          weekly_goal_hours?: number | null;
          pomodoro_work_minutes?: number | null;
          pomodoro_short_break_minutes?: number | null;
          pomodoro_long_break_minutes?: number | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      user_badges: {
        Row: {
          id: string;
          user_id: string;
          badge_type: string;
          earned_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          badge_type: string;
          earned_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          badge_type?: string;
          earned_at?: string;
        };
      };
      monthly_tasks: {
        Row: {
          id: string;
          user_id: string;
          subject_id: string | null;
          title: string;
          description: string | null;
          target_hours: number;
          completed_hours: number;
          is_completed: boolean;
          due_date: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          subject_id?: string | null;
          title: string;
          description?: string | null;
          target_hours?: number;
          completed_hours?: number;
          is_completed?: boolean;
          due_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          subject_id?: string | null;
          title?: string;
          description?: string | null;
          target_hours?: number;
          completed_hours?: number;
          is_completed?: boolean;
          due_date?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      user_activity: {
        Row: {
          id: string;
          user_id: string;
          activity_date: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          activity_date?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          activity_date?: string;
          created_at?: string;
        };
      };
      topic_goals: {
        Row: {
          id: string;
          user_id: string;
          subject_id: string;
          title: string;
          description: string | null;
          target_hours: number;
          completed_hours: number;
          is_completed: boolean;
          deadline: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          subject_id: string;
          title: string;
          description?: string | null;
          target_hours?: number;
          completed_hours?: number;
          is_completed?: boolean;
          deadline?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          subject_id?: string;
          title?: string;
          description?: string | null;
          target_hours?: number;
          completed_hours?: number;
          is_completed?: boolean;
          deadline?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
    Views: {};
    Functions: {
      get_user_study_streak: {
        Args: { user_uuid: string };
        Returns: number;
      };
      record_user_activity: {
        Args: { user_uuid: string };
        Returns: void;
      };
    };
    Enums: {};
    CompositeTypes: {};
  };
}
