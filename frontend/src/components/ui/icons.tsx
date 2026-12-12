/**
 * Maps the icon keys stored in the database (categories, amenities) to icons.
 */
import {
  AirVent, AlarmSmoke, Anchor, Bath, BriefcaseMedical, Building2, Car, Castle, ChefHat, Coffee, Dumbbell,
  FireExtinguisher, Flame, FlameKindling, Flower2, Heater, House, Laptop, Mountain, MountainSnow, PenTool,
  PlugZap, Sailboat, Shirt, Siren, Sparkles, TentTree, Tractor, TreePalm, Trees, Tv, Umbrella,
  WashingMachine, Waves, WavesLadder, Wheat, Wifi, Wind, type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  mountain: Mountain,
  waves: Waves,
  "tent-tree": TentTree,
  "waves-ladder": WavesLadder,
  "building-2": Building2,
  wheat: Wheat,
  sailboat: Sailboat,
  palmtree: TreePalm,
  castle: Castle,
  house: House,
  tractor: Tractor,
  trees: Trees,
  "pen-tool": PenTool,
  "mountain-snow": MountainSnow,
  wifi: Wifi,
  "chef-hat": ChefHat,
  "washing-machine": WashingMachine,
  "air-vent": AirVent,
  heater: Heater,
  laptop: Laptop,
  tv: Tv,
  wind: Wind,
  shirt: Shirt,
  bath: Bath,
  car: Car,
  "plug-zap": PlugZap,
  flame: Flame,
  "flame-kindling": FlameKindling,
  dumbbell: Dumbbell,
  coffee: Coffee,
  umbrella: Umbrella,
  anchor: Anchor,
  "flower-2": Flower2,
  siren: Siren,
  "alarm-smoke": AlarmSmoke,
  "briefcase-medical": BriefcaseMedical,
  "fire-extinguisher": FireExtinguisher,
};

export function DynamicIcon({ name, size = 24, className, strokeWidth = 1.5 }: {
  name: string;
  size?: number;
  className?: string;
  strokeWidth?: number;
}) {
  const Icon = ICONS[name] ?? Sparkles;
  return <Icon size={size} className={className} strokeWidth={strokeWidth} aria-hidden />;
}
