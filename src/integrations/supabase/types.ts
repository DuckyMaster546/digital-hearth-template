export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      archive_sites: {
        Row: {
          created_at: string;
          created_by: string;
          description: string | null;
          id: string;
          made_on: string | null;
          name: string;
          occasion: string | null;
          sort_order: number;
          thumbnail: string | null;
          updated_at: string;
          updated_by: string | null;
          url: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string;
          description?: string | null;
          id?: string;
          made_on?: string | null;
          name: string;
          occasion?: string | null;
          sort_order?: number;
          thumbnail?: string | null;
          updated_at?: string;
          updated_by?: string | null;
          url?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          description?: string | null;
          id?: string;
          made_on?: string | null;
          name?: string;
          occasion?: string | null;
          sort_order?: number;
          thumbnail?: string | null;
          updated_at?: string;
          updated_by?: string | null;
          url?: string | null;
        };
        Relationships: [];
      };
      countdowns: {
        Row: {
          created_at: string;
          created_by: string;
          emoji: string | null;
          id: string;
          is_pinned: boolean;
          note: string | null;
          sort_order: number;
          target_at: string;
          title: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string;
          emoji?: string | null;
          id?: string;
          is_pinned?: boolean;
          note?: string | null;
          sort_order?: number;
          target_at: string;
          title: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          emoji?: string | null;
          id?: string;
          is_pinned?: boolean;
          note?: string | null;
          sort_order?: number;
          target_at?: string;
          title?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      events: {
        Row: {
          created_at: string;
          created_by: string;
          description: string | null;
          event_date: string;
          event_time: string | null;
          id: string;
          is_recurring: boolean;
          location: string | null;
          place_id: string | null;
          title: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string;
          description?: string | null;
          event_date: string;
          event_time?: string | null;
          id?: string;
          is_recurring?: boolean;
          location?: string | null;
          place_id?: string | null;
          title: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          description?: string | null;
          event_date?: string;
          event_time?: string | null;
          id?: string;
          is_recurring?: boolean;
          location?: string | null;
          place_id?: string | null;
          title?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      game_results: {
        Row: {
          created_at: string;
          created_by: string;
          difficulty: string | null;
          duration_ms: number | null;
          game: string;
          id: string;
          moves: number | null;
          photos: string[];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string;
          difficulty?: string | null;
          duration_ms?: number | null;
          game: string;
          id?: string;
          moves?: number | null;
          photos?: string[];
        };
        Update: {
          created_at?: string;
          created_by?: string;
          difficulty?: string | null;
          duration_ms?: number | null;
          game?: string;
          id?: string;
          moves?: number | null;
          photos?: string[];
        };
        Relationships: [];
      };
      letters: {
        Row: {
          body: string;
          created_at: string;
          created_by: string;
          id: string;
          memory_id: string | null;
          opened_at: string | null;
          photos: string[];
          prompt: string | null;
          recipient: string;
          title: string;
          unlock_date: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          body: string;
          created_at?: string;
          created_by?: string;
          id?: string;
          memory_id?: string | null;
          opened_at?: string | null;
          photos?: string[];
          prompt?: string | null;
          recipient: string;
          title: string;
          unlock_date?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          body?: string;
          created_at?: string;
          created_by?: string;
          id?: string;
          memory_id?: string | null;
          opened_at?: string | null;
          photos?: string[];
          prompt?: string | null;
          recipient?: string;
          title?: string;
          unlock_date?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      memories: {
        Row: {
          created_at: string;
          created_by: string;
          description: string | null;
          id: string;
          is_featured: boolean;
          location: string | null;
          memory_date: string | null;
          photos: string[];
          place_id: string | null;
          title: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string;
          description?: string | null;
          id?: string;
          is_featured?: boolean;
          location?: string | null;
          memory_date?: string | null;
          photos?: string[];
          place_id?: string | null;
          title: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          description?: string | null;
          id?: string;
          is_featured?: boolean;
          location?: string | null;
          memory_date?: string | null;
          photos?: string[];
          place_id?: string | null;
          title?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      places: {
        Row: {
          created_at: string;
          created_by: string;
          description: string | null;
          id: string;
          kind: string;
          lat: number | null;
          lng: number | null;
          location_label: string | null;
          name: string;
          notes: string | null;
          photos: string[];
          potential_date: string | null;
          status: string | null;
          updated_at: string;
          updated_by: string | null;
          visited_date: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string;
          description?: string | null;
          id?: string;
          kind?: string;
          lat?: number | null;
          lng?: number | null;
          location_label?: string | null;
          name: string;
          notes?: string | null;
          photos?: string[];
          potential_date?: string | null;
          status?: string | null;
          updated_at?: string;
          updated_by?: string | null;
          visited_date?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          description?: string | null;
          id?: string;
          kind?: string;
          lat?: number | null;
          lng?: number | null;
          location_label?: string | null;
          name?: string;
          notes?: string | null;
          photos?: string[];
          potential_date?: string | null;
          status?: string | null;
          updated_at?: string;
          updated_by?: string | null;
          visited_date?: string | null;
        };
        Relationships: [];
      };
      plans: {
        Row: {
          created_at: string;
          created_by: string;
          done: boolean;
          done_at: string | null;
          id: string;
          kind: string;
          memory_id: string | null;
          notes: string | null;
          photos: string[];
          place_id: string | null;
          sort_order: number;
          target_date: string | null;
          title: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string;
          done?: boolean;
          done_at?: string | null;
          id?: string;
          kind?: string;
          memory_id?: string | null;
          notes?: string | null;
          photos?: string[];
          place_id?: string | null;
          sort_order?: number;
          target_date?: string | null;
          title: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          done?: boolean;
          done_at?: string | null;
          id?: string;
          kind?: string;
          memory_id?: string | null;
          notes?: string | null;
          photos?: string[];
          place_id?: string | null;
          sort_order?: number;
          target_date?: string | null;
          title?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "plans_memory_id_fkey";
            columns: ["memory_id"];
            isOneToOne: false;
            referencedRelation: "memories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "plans_place_id_fkey";
            columns: ["place_id"];
            isOneToOne: false;
            referencedRelation: "places";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string;
          id: string;
          person: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_name: string;
          id: string;
          person: string;
        };
        Update: {
          created_at?: string;
          display_name?: string;
          id?: string;
          person?: string;
        };
        Relationships: [];
      };
      settings: {
        Row: {
          key: string;
          updated_at: string;
          updated_by: string | null;
          value: string | null;
        };
        ComputedFields: never;
        Insert: {
          key: string;
          updated_at?: string;
          updated_by?: string | null;
          value?: string | null;
        };
        Update: {
          key?: string;
          updated_at?: string;
          updated_by?: string | null;
          value?: string | null;
        };
        Relationships: [];
      };
      songs: {
        Row: {
          artist: string | null;
          created_at: string;
          created_by: string;
          id: string;
          is_our_song: boolean;
          memory_id: string | null;
          note: string | null;
          sort_order: number;
          spotify_id: string | null;
          spotify_kind: string;
          spotify_url: string | null;
          title: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          artist?: string | null;
          created_at?: string;
          created_by?: string;
          id?: string;
          is_our_song?: boolean;
          memory_id?: string | null;
          note?: string | null;
          sort_order?: number;
          spotify_id?: string | null;
          spotify_kind?: string;
          spotify_url?: string | null;
          title?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          artist?: string | null;
          created_at?: string;
          created_by?: string;
          id?: string;
          is_our_song?: boolean;
          memory_id?: string | null;
          note?: string | null;
          sort_order?: number;
          spotify_id?: string | null;
          spotify_kind?: string;
          spotify_url?: string | null;
          title?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "songs_memory_id_fkey";
            columns: ["memory_id"];
            isOneToOne: false;
            referencedRelation: "memories";
            referencedColumns: ["id"];
          },
        ];
      };
      strips: {
        Row: {
          caption: string | null;
          created_at: string;
          created_by: string;
          id: string;
          images: string[];
          layout: string | null;
          made_together: boolean;
          names: string | null;
          source: string;
          strip_date: string | null;
          style: string | null;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          caption?: string | null;
          created_at?: string;
          created_by?: string;
          id?: string;
          images?: string[];
          layout?: string | null;
          made_together?: boolean;
          names?: string | null;
          source?: string;
          strip_date?: string | null;
          style?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          caption?: string | null;
          created_at?: string;
          created_by?: string;
          id?: string;
          images?: string[];
          layout?: string | null;
          made_together?: boolean;
          names?: string | null;
          source?: string;
          strip_date?: string | null;
          style?: string | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      surprise_events: {
        Row: {
          answer_name: string | null;
          answer_signature: string | null;
          answer_signed_at: string | null;
          available_from: string;
          created_at: string;
          created_by: string;
          final_message: string | null;
          final_photo: string | null;
          id: string;
          intro_message: string | null;
          is_active: boolean;
          recipient: string;
          teaser: string;
          title: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          answer_name?: string | null;
          answer_signature?: string | null;
          answer_signed_at?: string | null;
          available_from: string;
          created_at?: string;
          created_by?: string;
          final_message?: string | null;
          final_photo?: string | null;
          id?: string;
          intro_message?: string | null;
          is_active?: boolean;
          recipient?: string;
          teaser?: string;
          title: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          answer_name?: string | null;
          answer_signature?: string | null;
          answer_signed_at?: string | null;
          available_from?: string;
          created_at?: string;
          created_by?: string;
          final_message?: string | null;
          final_photo?: string | null;
          id?: string;
          intro_message?: string | null;
          is_active?: boolean;
          recipient?: string;
          teaser?: string;
          title?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      surprise_gifts: {
        Row: {
          code: string;
          created_at: string;
          event_id: string;
          id: string;
          image_url: string | null;
          position: number;
          title: string;
          why_message: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          created_at?: string;
          event_id: string;
          id?: string;
          image_url?: string | null;
          position: number;
          title: string;
          why_message?: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          event_id?: string;
          id?: string;
          image_url?: string | null;
          position?: number;
          title?: string;
          why_message?: string;
        };
        Relationships: [
          {
            foreignKeyName: "surprise_gifts_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "surprise_events";
            referencedColumns: ["id"];
          },
        ];
      };
      surprise_unlocks: {
        Row: {
          gift_id: string;
          id: string;
          unlocked_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          gift_id: string;
          id?: string;
          unlocked_at?: string;
          user_id: string;
        };
        Update: {
          gift_id?: string;
          id?: string;
          unlocked_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "surprise_unlocks_gift_id_fkey";
            columns: ["gift_id"];
            isOneToOne: false;
            referencedRelation: "surprise_gifts";
            referencedColumns: ["id"];
          },
        ];
      };
      timeline_events: {
        Row: {
          created_at: string;
          created_by: string;
          description: string | null;
          event_date: string;
          id: string;
          is_milestone: boolean;
          location: string | null;
          notes: string | null;
          photos: string[];
          place_id: string | null;
          title: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string;
          description?: string | null;
          event_date: string;
          id?: string;
          is_milestone?: boolean;
          location?: string | null;
          notes?: string | null;
          photos?: string[];
          place_id?: string | null;
          title: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          description?: string | null;
          event_date?: string;
          id?: string;
          is_milestone?: boolean;
          location?: string | null;
          notes?: string | null;
          photos?: string[];
          place_id?: string | null;
          title?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      person_of: { Args: { _user_id: string }; Returns: string };
    };
    Enums: {
      app_role: "admin" | "member";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "member"],
    },
  },
} as const;
