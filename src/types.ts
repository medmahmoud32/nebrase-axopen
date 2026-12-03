export interface Exhibit {
  id: string;
  year: number;
  title: string;
  summary: string;
  description: string;
  visual: string;
  alt: string;
  future: boolean;
}

export interface Room {
  id: string;
  name: string;
  icon: string;
  color: string;
  intro: string;
  exhibits: Exhibit[];
}

export interface Museum {
  title: string;
  tagline: string;
  rooms: Room[];
}
