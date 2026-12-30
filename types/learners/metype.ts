export type UserProfile = {
  name?: string;
  email?: string;
  bio?: string;
  expertise?: string;
  image_url?: string;
  created_at?: string;
};

// What /api/profile returns. `profile` is null until the person creates one.
export interface MePesponse {
  email?: string;
  profile?: Partial<UserProfile> | null;
}
