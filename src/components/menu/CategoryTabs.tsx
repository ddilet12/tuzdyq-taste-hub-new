import { useLang } from '@/context/LangContext';
import { useMenu } from '@/context/MenuContext';
import { Edit, Plus } from 'lucide-react';

interface Props {
  active: string;
  onSelect: (cat: string) => void;
  onEditCategory?: (cat: string) => void;
  onAddCategory?: () => void;
}

const CategoryTabs = ({ active, onSelect, onEditCategory, onAddCategory }: Props) => {
  const { lang } = useLang();
  const { categories, editMode } = useMenu();

  // Obtain categories keys dynamically to preserve ordering
  const categoryKeys = Object.keys(categories);

  return (
    <div className="sticky top-0 z-30 bg-background/95 backdrop-blur-sm border-b border-border">
      <div className="flex gap-1.5 px-3 py-2.5 overflow-x-auto hide-scrollbar items-center">
        {categoryKeys.map(cat => (
          <button
            key={cat}
            onClick={() => onSelect(cat)}
            className={`flex items-center gap-1.5 whitespace-nowrap px-3.5 py-2 rounded-full text-[13px] font-medium transition-all ${
              active === cat
                ? 'bg-primary text-primary-foreground shadow-md'
                : 'bg-secondary text-secondary-foreground hover:bg-primary/20'
            }`}
          >
            <span>{categories[cat]?.[lang] || cat}</span>
            {editMode && (
              <span className="flex items-center gap-1 ml-0.5 border-l border-current/20 pl-1.5">
                <Edit
                  className="w-3.5 h-3.5 hover:text-primary-foreground/80 hover:scale-110 transition-transform"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEditCategory?.(cat);
                  }}
                  title="Редактировать категорию"
                />
              </span>
            )}
          </button>
        ))}

        {editMode && (
          <button
            onClick={onAddCategory}
            className="flex items-center gap-1 whitespace-nowrap px-3.5 py-2 rounded-full text-[13px] font-medium bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-all active:scale-95 shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Категория</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default CategoryTabs;
