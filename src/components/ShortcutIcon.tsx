import {
  BookOpen,
  Calendar,
  Code2,
  FileText,
  Folder,
  Globe,
  Layers,
  Mail,
  MapPin,
  MessageSquare,
  Music,
  PenTool,
  Play,
  Search,
  Terminal,
} from 'lucide-react';

interface ShortcutIconProps {
  iconKey?: string;
  className?: string;
}

export function ShortcutIcon({ iconKey = 'globe', className = 'w-4 h-4' }: ShortcutIconProps) {
  switch (iconKey) {
    case 'play':
      return <Play className={className} />;
    case 'search':
      return <Search className={className} />;
    case 'mail':
      return <Mail className={className} />;
    case 'map':
      return <MapPin className={className} />;
    case 'folder':
      return <Folder className={className} />;
    case 'file':
      return <FileText className={className} />;
    case 'calendar':
      return <Calendar className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'terminal':
      return <Terminal className={className} />;
    case 'music':
      return <Music className={className} />;
    case 'message':
      return <MessageSquare className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'pen':
      return <PenTool className={className} />;
    case 'globe':
    default:
      return <Globe className={className} />;
  }
}
