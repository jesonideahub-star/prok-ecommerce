import {
  Bean,
  BedDouble,
  BriefcaseBusiness,
  Coffee,
  CupSoda,
  GlassWater,
  House,
  Milk,
  Package,
  Settings2,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

const icons: Record<string, LucideIcon> = {
  bean: Bean,
  coffee: Coffee,
  flavour: CupSoda,
  hotel: BedDouble,
  home: House,
  milk: Milk,
  office: BriefcaseBusiness,
  package: Package,
  restaurant: UtensilsCrossed,
  sauce: GlassWater,
  settings: Settings2,
};

export function NavigationMenuIcon({
  name,
  className,
  strokeWidth = 1.8,
}: {
  name: string;
  className?: string;
  strokeWidth?: number;
}) {
  const Icon = icons[name] ?? Coffee;
  return <Icon className={className} strokeWidth={strokeWidth} />;
}
