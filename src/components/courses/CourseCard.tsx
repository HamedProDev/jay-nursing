import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, Users, BookOpen } from "lucide-react";

interface CourseCardProps {
  id: string;
  title: string;
  description: string | null;
  image_url: string | null;
  instructor_name: string | null;
  duration: string | null;
  level: string | null;
  price: number | null;
  is_published: boolean;
  onEnroll?: (courseId: string) => void;
  onEdit?: (courseId: string) => void;
  isAdmin?: boolean;
  isEnrolled?: boolean;
}

const CourseCard = ({
  id,
  title,
  description,
  image_url,
  instructor_name,
  duration,
  level,
  price,
  is_published,
  onEnroll,
  onEdit,
  isAdmin,
  isEnrolled
}: CourseCardProps) => {
  return (
    <div className="bg-card rounded-xl shadow-card overflow-hidden hover:shadow-card-hover transition-shadow">
      {/* Image */}
      <div className="h-48 gradient-hero flex items-center justify-center relative">
        {image_url ? (
          <img 
            src={image_url} 
            alt={title} 
            className="w-full h-full object-cover"
          />
        ) : (
          <BookOpen className="w-16 h-16 text-primary-foreground" />
        )}
        {!is_published && (
          <Badge variant="secondary" className="absolute top-3 right-3">
            Draft
          </Badge>
        )}
      </div>

      {/* Content */}
      <div className="p-6">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="text-lg font-semibold text-foreground line-clamp-2">{title}</h3>
          {level && (
            <Badge variant="outline" className="flex-shrink-0">
              {level}
            </Badge>
          )}
        </div>
        
        {description && (
          <p className="text-muted-foreground text-sm mb-4 line-clamp-2">
            {description}
          </p>
        )}

        {/* Meta */}
        <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
          {instructor_name && (
            <div className="flex items-center gap-1">
              <Users className="w-4 h-4" />
              <span>{instructor_name}</span>
            </div>
          )}
          {duration && (
            <div className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              <span>{duration}</span>
            </div>
          )}
        </div>

        {/* Price & Actions */}
        <div className="flex items-center justify-between">
          <div className="text-lg font-bold text-primary">
            {price && price > 0 ? `$${price}` : 'Free'}
          </div>
          <div className="flex gap-2">
            {isAdmin && onEdit && (
              <Button variant="outline" size="sm" onClick={() => onEdit(id)}>
                Edit
              </Button>
            )}
            {!isAdmin && onEnroll && (
              <Button 
                size="sm" 
                onClick={() => onEnroll(id)}
                disabled={isEnrolled}
              >
                {isEnrolled ? 'Continue Learning' : 'Start Learning'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourseCard;
