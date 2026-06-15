import { useLang } from '@/context/LangContext';
import { useCart } from '@/context/CartContext';
import { useMenu } from '@/context/MenuContext';
import { ui } from '@/data/translations';
import type { MenuItem } from '@/data/menuItems';
import { Plus, Minus, Edit, Trash2 } from 'lucide-react';

interface MenuCardProps {
  item: MenuItem;
  onEdit?: (item: MenuItem) => void;
}

const MenuCard = ({ item, onEdit }: MenuCardProps) => {
  const { lang } = useLang();
  const { items, addItem, updateQuantity } = useCart();
  const { dishImages, editMode, deleteDish } = useMenu();
  const cartItem = items.find(ci => ci.item.id === item.id);
  const qty = cartItem?.quantity || 0;

  const formatPrice = (p: number) => p.toLocaleString('ru-RU') + ' ' + ui.currency[lang];
  const imageUrl = dishImages[item.id] || "/placeholder.svg";

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`Вы уверены, что хотите удалить "${item.name[lang]}"?`)) {
      deleteDish(item.id);
    }
  };

  return (
    <div className="group rounded-xl bg-card border border-border hover:border-primary/40 transition-all overflow-hidden flex flex-col h-full relative">
      {/* Edit Mode Buttons Overlay */}
      {editMode && (
        <div className="absolute top-2 right-2 z-10 flex gap-1.5">
          <button
            onClick={() => onEdit?.(item)}
            className="w-8 h-8 rounded-full bg-background/80 hover:bg-primary hover:text-primary-foreground backdrop-blur-sm flex items-center justify-center text-foreground transition-all shadow-md active:scale-95"
            title="Редактировать"
          >
            <Edit className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleDelete}
            className="w-8 h-8 rounded-full bg-background/80 hover:bg-destructive hover:text-destructive-foreground backdrop-blur-sm flex items-center justify-center text-foreground transition-all shadow-md active:scale-95"
            title="Удалить"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Dish Image Container */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-secondary/30">
        <img
          src={imageUrl}
          alt={item.name[lang]}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          onError={(e) => {
            (e.target as HTMLImageElement).src = "/placeholder.svg";
          }}
        />
      </div>

      <div className="p-3 flex flex-col justify-between flex-1 gap-2.5">
        <div>
          <h3 className="text-[14px] font-semibold text-foreground leading-snug line-clamp-2 min-h-[2.5rem]">
            {item.name[lang]}
          </h3>
          {item.description?.[lang] && (
            <p className="text-[12px] text-muted-foreground line-clamp-2 mt-1 leading-relaxed min-h-[2rem]">
              {item.description[lang]}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between mt-auto pt-1">
          <span className="text-primary font-bold text-[14px]">{formatPrice(item.price)}</span>
          <div className="flex items-center gap-2 shrink-0">
            {editMode ? (
              <button
                onClick={() => onEdit?.(item)}
                className="px-2.5 py-1.5 rounded-lg bg-secondary text-secondary-foreground hover:bg-primary/20 text-xs font-medium transition-colors"
              >
                Редакт.
              </button>
            ) : qty > 0 ? (
              <>
                <button
                  onClick={() => updateQuantity(item.id, qty - 1)}
                  className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-foreground hover:bg-primary/20 transition-colors active:scale-90"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-5 text-center text-xs font-semibold text-foreground">{qty}</span>
                <button
                  onClick={() => addItem(item)}
                  className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground hover:bg-primary/80 transition-colors active:scale-90"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <button
                onClick={() => addItem(item)}
                className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground hover:bg-primary/80 transition-colors active:scale-90"
              >
                <Plus className="w-4.5 h-4.5" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MenuCard;
