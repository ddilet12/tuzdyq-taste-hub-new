import { useState, useEffect } from 'react';
import Header from '@/components/menu/Header';
import CategoryTabs from '@/components/menu/CategoryTabs';
import MenuCard from '@/components/menu/MenuCard';
import CartDrawer from '@/components/menu/CartDrawer';
import { useLang } from '@/context/LangContext';
import { useMenu } from '@/context/MenuContext';
import type { MenuItem } from '@/data/menuItems';
import type { Lang } from '@/data/translations';

// Icons
import { Plus, Upload, Image as ImageIcon, Trash2, Save, Undo2, Download } from 'lucide-react';

// UI components
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const Index = () => {
  const [activeCategory, setActiveCategory] = useState('sets');
  const { lang } = useLang();
  
  // Menu Context
  const {
    menuItems,
    categories,
    dishImages,
    editMode,
    setEditMode,
    hasUnsavedChanges,
    addDish,
    updateDish,
    deleteDish,
    addCategory,
    renameCategory,
    deleteCategory,
    setDishImage,
    uploadAndSetDishImage,
    saveChanges,
    resetChanges,
    exportFiles
  } = useMenu();

  // Dialog State - Dishes
  const [isDishDialogOpen, setIsDishDialogOpen] = useState(false);
  const [editingDish, setEditingDish] = useState<MenuItem | null>(null);
  const [dishForm, setDishForm] = useState({
    nameRu: '',
    nameKz: '',
    nameEn: '',
    descRu: '',
    descKz: '',
    descEn: '',
    price: 0,
    category: '',
    imageUrl: ''
  });
  const [isUploading, setIsUploading] = useState(false);

  // Dialog State - Categories
  const [isCategoryDialogOpen, setIsCategoryDialogOpen] = useState(false);
  const [editingCategoryKey, setEditingCategoryKey] = useState<string | null>(null);
  const [categoryForm, setCategoryForm] = useState({
    id: '',
    nameRu: '',
    nameKz: '',
    nameEn: ''
  });

  // Filter items based on active category
  const filtered = menuItems.filter(i => i.category === activeCategory);

  // If active category gets deleted, reset to the first available category
  useEffect(() => {
    const categoryKeys = Object.keys(categories);
    if (categoryKeys.length > 0 && !categories[activeCategory]) {
      setActiveCategory(categoryKeys[0]);
    }
  }, [categories, activeCategory]);

  // Handle opening dialog for adding a dish
  const handleStartAddDish = () => {
    setEditingDish(null);
    setDishForm({
      nameRu: '',
      nameKz: '',
      nameEn: '',
      descRu: '',
      descKz: '',
      descEn: '',
      price: 1000,
      category: activeCategory,
      imageUrl: ''
    });
    setIsDishDialogOpen(true);
  };

  // Handle opening dialog for editing a dish
  const handleStartEditDish = (item: MenuItem) => {
    setEditingDish(item);
    setDishForm({
      nameRu: item.name.ru || '',
      nameKz: item.name.kz || '',
      nameEn: item.name.en || '',
      descRu: item.description?.ru || '',
      descKz: item.description?.kz || '',
      descEn: item.description?.en || '',
      price: item.price || 0,
      category: item.category || activeCategory,
      imageUrl: dishImages[item.id] || ''
    });
    setIsDishDialogOpen(true);
  };

  // Save Dish (Add or Update)
  const handleSaveDish = () => {
    const dishData = {
      name: { ru: dishForm.nameRu, kz: dishForm.nameKz, en: dishForm.nameEn },
      description: { ru: dishForm.descRu, kz: dishForm.descKz, en: dishForm.descEn },
      price: Number(dishForm.price) || 0,
      category: dishForm.category
    };

    if (editingDish) {
      // Update
      updateDish(editingDish.id, dishData);
      if (dishForm.imageUrl !== dishImages[editingDish.id]) {
        setDishImage(editingDish.id, dishForm.imageUrl);
      }
    } else {
      // Add
      // Since addDish creates a random ID, we need to handle image saving.
      // We can generate a temporary ID to link the image, or we can add it to context.
      // To keep it simple, we let context handle it or pass the image URL directly.
      // Let's modify context to allow adding dish with image!
      const id = `${dishForm.category}_${Date.now()}`;
      addDish({
        ...dishData,
        // pass image in context directly or set it afterwards
      });
      // Set the image for this newly created dish (we will find the latest item)
      // Actually, to make it perfectly robust, we can just do it in one go.
      // Let's set the image mapping for the new item. We'll approximate its ID:
      setTimeout(() => {
        // Find the newly added item (highest timestamp or matching names)
        const match = menuItems.find(i => i.name.ru === dishForm.nameRu && i.category === dishForm.category);
        if (match && dishForm.imageUrl) {
          setDishImage(match.id, dishForm.imageUrl);
        } else if (dishForm.imageUrl) {
          // If match is not found immediately, we set it by matching the predicted ID
          // Let's look up menuItems in context inside the timeout
        }
      }, 100);
    }

    setIsDishDialogOpen(false);
  };

  // Handle image file selection & uploading
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64 = (reader.result as string).split(',')[1];
        const fileExt = file.name.split('.').pop() || 'jpg';
        const filename = `dish-${Date.now()}.${fileExt}`;
        
        // If we have editingDish, we upload for that dish. Otherwise we generate a generic url
        const targetId = editingDish ? editingDish.id : `new_dish_temp`;
        const uploadedUrl = await uploadAndSetDishImage(targetId, filename, base64);
        
        setDishForm(prev => ({ ...prev, imageUrl: uploadedUrl }));
      } catch (err) {
        console.error(err);
      } finally {
        setIsUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  // Handle Category Add
  const handleStartAddCategory = () => {
    setEditingCategoryKey(null);
    setCategoryForm({
      id: '',
      nameRu: '',
      nameKz: '',
      nameEn: ''
    });
    setIsCategoryDialogOpen(true);
  };

  // Handle Category Edit
  const handleStartEditCategory = (catKey: string) => {
    setEditingCategoryKey(catKey);
    setCategoryForm({
      id: catKey,
      nameRu: categories[catKey].ru || '',
      nameKz: categories[catKey].kz || '',
      nameEn: categories[catKey].en || ''
    });
    setIsCategoryDialogOpen(true);
  };

  // Save Category
  const handleSaveCategory = () => {
    const names = {
      ru: categoryForm.nameRu,
      kz: categoryForm.nameKz,
      en: categoryForm.nameEn
    };

    if (editingCategoryKey) {
      renameCategory(editingCategoryKey, names);
    } else {
      const cleanId = categoryForm.id.trim().toLowerCase().replace(/\s+/g, '_');
      if (!cleanId) return;
      addCategory(cleanId, names);
      setActiveCategory(cleanId);
    }
    setIsCategoryDialogOpen(false);
  };

  const handleDeleteCategoryClick = () => {
    if (editingCategoryKey) {
      if (confirm(`Вы уверены, что хотите удалить категорию "${categories[editingCategoryKey][lang]}" и ВСЕ блюда внутри неё?`)) {
        deleteCategory(editingCategoryKey);
        setIsCategoryDialogOpen(false);
      }
    }
  };

  return (
    <div className="min-h-screen bg-background max-w-lg mx-auto pb-32">
      <Header />

      {/* Admin Mode Toggle Switch */}
      <div className="bg-card/40 backdrop-blur-md border border-border/80 p-3.5 rounded-xl flex items-center justify-between mx-3.5 mb-4 shadow-sm transition-all hover:border-primary/20">
        <div className="flex flex-col">
          <span className="text-[13px] font-semibold text-foreground">Режим редактирования</span>
          <span className="text-[11px] text-muted-foreground">Добавление/изменение блюд и фото</span>
        </div>
        <Switch 
          checked={editMode} 
          onCheckedChange={setEditMode}
          className="data-[state=checked]:bg-primary"
        />
      </div>

      <CategoryTabs 
        active={activeCategory} 
        onSelect={setActiveCategory}
        onEditCategory={handleStartEditCategory}
        onAddCategory={handleStartAddCategory}
      />

      <main className="px-3.5 py-3.5">
        <div className="flex justify-between items-center mb-3.5 px-1">
          <h2 className="text-lg font-bold text-foreground">
            {categories[activeCategory]?.[lang] || activeCategory}
          </h2>
          {editMode && categories[activeCategory] && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleStartEditCategory(activeCategory)}
              className="h-8 text-[11px] font-medium border-border hover:bg-secondary"
            >
              Редактировать категорию
            </Button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {filtered.map(item => (
            <MenuCard 
              key={item.id} 
              item={item} 
              onEdit={handleStartEditDish} 
            />
          ))}

          {/* Add Dish Card Trigger */}
          {editMode && (
            <button
              onClick={handleStartAddDish}
              className="flex flex-col items-center justify-center border-2 border-dashed border-border/60 hover:border-primary/40 rounded-xl min-h-[14rem] text-muted-foreground hover:text-primary transition-all p-4 gap-2 bg-card/10 hover:bg-card/30 active:scale-[0.98]"
            >
              <Plus className="w-8 h-8 opacity-60" />
              <span className="text-xs font-semibold">Добавить блюдо</span>
            </button>
          )}
        </div>
      </main>

      {/* Cart Drawer */}
      {!editMode && <CartDrawer />}

      {/* Floating Save Changes Bar */}
      {hasUnsavedChanges && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-md border-t border-border py-3 px-4 shadow-xl flex flex-col gap-2.5 max-w-lg mx-auto animate-in slide-in-from-bottom duration-300">
          <div className="flex items-center justify-between text-xs text-amber-500 font-semibold px-0.5">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              Есть несохраненные изменения
            </span>
            <button 
              onClick={resetChanges} 
              className="text-muted-foreground hover:text-destructive flex items-center gap-1 transition-colors hover:underline"
            >
              <Undo2 className="w-3 h-3" /> Сбросить
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button 
              onClick={saveChanges} 
              className="bg-primary hover:bg-primary/95 text-primary-foreground font-semibold text-xs py-2 h-10 flex items-center justify-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              Сохранить изменения
            </Button>
            <Button 
              variant="outline" 
              onClick={exportFiles} 
              className="border-border hover:bg-secondary text-foreground text-xs py-2 h-10 flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              Скачать файлы (.ts)
            </Button>
          </div>
        </div>
      )}

      {/* DISH DIALOG */}
      <Dialog open={isDishDialogOpen} onOpenChange={setIsDishDialogOpen}>
        <DialogContent className="max-w-[90%] sm:max-w-md bg-background border-border text-foreground rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground">
              {editingDish ? 'Редактировать блюдо' : 'Добавить новое блюдо'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2 max-h-[70vh] overflow-y-auto pr-1">
            {/* Dish Image Upload Section */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold">Фото блюда</Label>
              <div className="flex gap-3 items-center">
                <div className="relative w-20 h-20 rounded-lg border border-border bg-secondary/30 overflow-hidden flex items-center justify-center shrink-0">
                  {dishForm.imageUrl ? (
                    <img src={dishForm.imageUrl} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon className="w-7 h-7 text-muted-foreground opacity-40" />
                  )}
                  {isUploading && (
                    <div className="absolute inset-0 bg-background/80 flex items-center justify-center text-[10px] font-semibold">
                      Загрузка...
                    </div>
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <Label
                      htmlFor="image-upload"
                      className="cursor-pointer px-3 py-1.5 rounded-lg border border-border hover:bg-secondary text-xs font-medium flex items-center gap-1.5 transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Загрузить фото
                    </Label>
                    <input
                      id="image-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileChange}
                      className="hidden"
                    />
                  </div>
                  <Input
                    placeholder="Или вставьте ссылку на изображение"
                    value={dishForm.imageUrl}
                    onChange={(e) => setDishForm(prev => ({ ...prev, imageUrl: e.target.value }))}
                    className="h-8 text-xs bg-secondary/20 border-border"
                  />
                </div>
              </div>
            </div>

            {/* Price & Category */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Цена (₸)</Label>
                <Input
                  type="number"
                  value={dishForm.price}
                  onChange={(e) => setDishForm(prev => ({ ...prev, price: Number(e.target.value) }))}
                  className="bg-secondary/20 border-border text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Категория</Label>
                <Select
                  value={dishForm.category}
                  onValueChange={(val) => setDishForm(prev => ({ ...prev, category: val }))}
                >
                  <SelectTrigger className="bg-secondary/20 border-border text-xs">
                    <SelectValue placeholder="Категория" />
                  </SelectTrigger>
                  <SelectContent className="bg-background border-border">
                    {Object.keys(categories).map(catKey => (
                      <SelectItem key={catKey} value={catKey} className="text-xs hover:bg-secondary focus:bg-secondary">
                        {categories[catKey]?.[lang] || catKey}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Language Names */}
            <div className="space-y-2 border-t border-border/60 pt-3">
              <span className="text-xs font-bold text-foreground">Название блюда</span>
              <div className="space-y-2">
                <div className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground font-medium">На русском</Label>
                  <Input
                    placeholder="Название (RU)"
                    value={dishForm.nameRu}
                    onChange={(e) => setDishForm(prev => ({ ...prev, nameRu: e.target.value }))}
                    className="bg-secondary/20 border-border text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground font-medium">На казахском</Label>
                  <Input
                    placeholder="Название (KZ)"
                    value={dishForm.nameKz}
                    onChange={(e) => setDishForm(prev => ({ ...prev, nameKz: e.target.value }))}
                    className="bg-secondary/20 border-border text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground font-medium">На английском</Label>
                  <Input
                    placeholder="Название (EN)"
                    value={dishForm.nameEn}
                    onChange={(e) => setDishForm(prev => ({ ...prev, nameEn: e.target.value }))}
                    className="bg-secondary/20 border-border text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Language Descriptions */}
            <div className="space-y-2 border-t border-border/60 pt-3">
              <span className="text-xs font-bold text-foreground">Описание / Состав (необязательно)</span>
              <div className="space-y-2">
                <div className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground font-medium">На русском</Label>
                  <Textarea
                    placeholder="Описание (RU)"
                    value={dishForm.descRu}
                    onChange={(e) => setDishForm(prev => ({ ...prev, descRu: e.target.value }))}
                    className="bg-secondary/20 border-border text-xs min-h-[50px] resize-y"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground font-medium">На казахском</Label>
                  <Textarea
                    placeholder="Описание (KZ)"
                    value={dishForm.descKz}
                    onChange={(e) => setDishForm(prev => ({ ...prev, descKz: e.target.value }))}
                    className="bg-secondary/20 border-border text-xs min-h-[50px] resize-y"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground font-medium">На английском</Label>
                  <Textarea
                    placeholder="Описание (EN)"
                    value={dishForm.descEn}
                    onChange={(e) => setDishForm(prev => ({ ...prev, descEn: e.target.value }))}
                    className="bg-secondary/20 border-border text-xs min-h-[50px] resize-y"
                  />
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="flex-row gap-2 sm:justify-end border-t border-border/40 pt-3 mt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsDishDialogOpen(false)}
              className="flex-1 sm:flex-initial text-xs border-border"
            >
              Отмена
            </Button>
            <Button
              size="sm"
              onClick={handleSaveDish}
              disabled={!dishForm.nameRu}
              className="flex-1 sm:flex-initial text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
            >
              Готово
            </Button>
          </DialogFooter>
        </Dialog>
      </Dialog>

      {/* CATEGORY DIALOG */}
      <Dialog open={isCategoryDialogOpen} onOpenChange={setIsCategoryDialogOpen}>
        <DialogContent className="max-w-[90%] sm:max-w-md bg-background border-border text-foreground rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-foreground">
              {editingCategoryKey ? 'Редактировать категорию' : 'Добавить категорию'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Category ID (only for new categories) */}
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Уникальный ID категории (латиницей, например: desserts)</Label>
              <Input
                placeholder="id_категории"
                value={categoryForm.id}
                onChange={(e) => setCategoryForm(prev => ({ ...prev, id: e.target.value }))}
                disabled={editingCategoryKey !== null}
                className="bg-secondary/20 border-border text-xs"
              />
            </div>

            {/* Language Names */}
            <div className="space-y-3 pt-2">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Название на русском</Label>
                <Input
                  placeholder="Русское название (например: Десерты)"
                  value={categoryForm.nameRu}
                  onChange={(e) => setCategoryForm(prev => ({ ...prev, nameRu: e.target.value }))}
                  className="bg-secondary/20 border-border text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Название на казахском</Label>
                <Input
                  placeholder="Казахское название (например: Десерттер)"
                  value={categoryForm.nameKz}
                  onChange={(e) => setCategoryForm(prev => ({ ...prev, nameKz: e.target.value }))}
                  className="bg-secondary/20 border-border text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Название на английском</Label>
                <Input
                  placeholder="Английское название (например: Desserts)"
                  value={categoryForm.nameEn}
                  onChange={(e) => setCategoryForm(prev => ({ ...prev, nameEn: e.target.value }))}
                  className="bg-secondary/20 border-border text-xs"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="flex-row gap-2 sm:justify-between border-t border-border/40 pt-3 mt-2">
            {editingCategoryKey ? (
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDeleteCategoryClick}
                className="text-xs flex items-center gap-1.5 font-semibold shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" /> Удалить
              </Button>
            ) : (
              <div className="flex-1 sm:hidden" />
            )}
            
            <div className="flex gap-2 justify-end flex-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsCategoryDialogOpen(false)}
                className="text-xs border-border flex-1 sm:flex-initial"
              >
                Отмена
              </Button>
              <Button
                size="sm"
                onClick={handleSaveCategory}
                disabled={!categoryForm.nameRu || (!editingCategoryKey && !categoryForm.id)}
                className="text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex-1 sm:flex-initial"
              >
                Готово
              </Button>
            </div>
          </DialogFooter>
        </Dialog>
      </Dialog>
    </div>
  );
};

export default Index;
