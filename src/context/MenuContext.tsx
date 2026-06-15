import React, { createContext, useContext, useState, useEffect } from 'react';
import { menuItems as initialMenuItems, MenuItem } from '@/data/menuItems';
import { dishImages as initialDishImages } from '@/data/dishImages';
import { categories as initialCategories, Lang } from '@/data/translations';
import { toast } from 'sonner';

interface MenuContextType {
  menuItems: MenuItem[];
  dishImages: Record<string, string>;
  categories: Record<string, Record<Lang, string>>;
  editMode: boolean;
  setEditMode: (val: boolean) => void;
  hasUnsavedChanges: boolean;
  addDish: (dish: Omit<MenuItem, 'id'>) => void;
  updateDish: (id: string, updated: Partial<MenuItem>) => void;
  deleteDish: (id: string) => void;
  addCategory: (id: string, names: Record<Lang, string>) => void;
  renameCategory: (id: string, names: Record<Lang, string>) => void;
  deleteCategory: (id: string) => void;
  setDishImage: (id: string, imageUrl: string) => void;
  uploadAndSetDishImage: (id: string, filename: string, base64: string) => Promise<string>;
  saveChanges: () => Promise<boolean>;
  resetChanges: () => void;
  exportFiles: () => void;
}

const MenuContext = createContext<MenuContextType | undefined>(undefined);

export const MenuProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [dishImages, setDishImages] = useState<Record<string, string>>({});
  const [categories, setCategories] = useState<Record<string, Record<Lang, string>>>({});
  const [editMode, setEditMode] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Load initial data
  useEffect(() => {
    const localMenu = localStorage.getItem('tuzdyq_menuItems');
    const localImages = localStorage.getItem('tuzdyq_dishImages');
    const localCategories = localStorage.getItem('tuzdyq_categories');

    if (localMenu) {
      setMenuItems(JSON.parse(localMenu));
    } else {
      setMenuItems(initialMenuItems);
    }

    if (localImages) {
      setDishImages(JSON.parse(localImages));
    } else {
      setDishImages(initialDishImages);
    }

    if (localCategories) {
      setCategories(JSON.parse(localCategories));
    } else {
      setCategories(initialCategories);
    }
  }, []);

  const markChanged = (newItems: MenuItem[], newImages: Record<string, string>, newCategories: Record<string, Record<Lang, string>>) => {
    setMenuItems(newItems);
    setDishImages(newImages);
    setCategories(newCategories);
    setHasUnsavedChanges(true);

    // Save to temp drafts in localStorage
    localStorage.setItem('tuzdyq_menuItems_draft', JSON.stringify(newItems));
    localStorage.setItem('tuzdyq_dishImages_draft', JSON.stringify(newImages));
    localStorage.setItem('tuzdyq_categories_draft', JSON.stringify(newCategories));
  };

  const addDish = (dish: Omit<MenuItem, 'id'>) => {
    const id = `${dish.category}_${Date.now()}`;
    const newItem: MenuItem = { ...dish, id };
    const nextItems = [...menuItems, newItem];
    markChanged(nextItems, dishImages, categories);
    toast.success('Блюдо успешно добавлено');
  };

  const updateDish = (id: string, updated: Partial<MenuItem>) => {
    const nextItems = menuItems.map(item => item.id === id ? { ...item, ...updated } : item);
    markChanged(nextItems, dishImages, categories);
    toast.success('Блюдо обновлено');
  };

  const deleteDish = (id: string) => {
    const nextItems = menuItems.filter(item => item.id !== id);
    const nextImages = { ...dishImages };
    delete nextImages[id];
    markChanged(nextItems, nextImages, categories);
    toast.success('Блюдо удалено');
  };

  const addCategory = (id: string, names: Record<Lang, string>) => {
    if (categories[id]) {
      toast.error('Категория с таким ID уже существует');
      return;
    }
    const nextCategories = { ...categories, [id]: names };
    markChanged(menuItems, dishImages, nextCategories);
    toast.success('Категория добавлена');
  };

  const renameCategory = (id: string, names: Record<Lang, string>) => {
    const nextCategories = { ...categories, [id]: names };
    markChanged(menuItems, dishImages, nextCategories);
    toast.success('Категория переименована');
  };

  const deleteCategory = (id: string) => {
    const nextCategories = { ...categories };
    delete nextCategories[id];
    // Remove all dishes in this category
    const nextItems = menuItems.filter(item => item.category !== id);
    markChanged(nextItems, dishImages, nextCategories);
    toast.success('Категория и её блюда удалены');
  };

  const setDishImage = (id: string, imageUrl: string) => {
    const nextImages = { ...dishImages, [id]: imageUrl };
    markChanged(menuItems, nextImages, categories);
  };

  const uploadAndSetDishImage = async (id: string, filename: string, base64: string): Promise<string> => {
    try {
      const res = await fetch('/api/upload-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename, base64 }),
      });
      if (!res.ok) throw new Error('API не отвечает');
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Ошибка при загрузке');
      
      const nextImages = { ...dishImages, [id]: data.url };
      markChanged(menuItems, nextImages, categories);
      toast.success('Фото успешно загружено');
      return data.url;
    } catch (err: any) {
      console.error(err);
      // Fallback: save image directly as base64 string in local storage for preview
      const nextImages = { ...dishImages, [id]: `data:image/jpeg;base64,${base64}` };
      markChanged(menuItems, nextImages, categories);
      toast.warning('Фото сохранено локально (разработчик API недоступен)');
      return `data:image/jpeg;base64,${base64}`;
    }
  };

  const saveChanges = async (): Promise<boolean> => {
    // Save to real localStorage
    localStorage.setItem('tuzdyq_menuItems', JSON.stringify(menuItems));
    localStorage.setItem('tuzdyq_dishImages', JSON.stringify(dishImages));
    localStorage.setItem('tuzdyq_categories', JSON.stringify(categories));

    // Try posting to local API
    try {
      const res = await fetch('/api/save-menu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ menuItems, dishImages, categories }),
      });
      
      if (!res.ok) throw new Error('API server returned error');
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Save failed');
      
      setHasUnsavedChanges(false);
      toast.success('Изменения сохранены в исходный код проекта!');
      return true;
    } catch (err) {
      console.warn('API save failed. Saving only to local storage.', err);
      setHasUnsavedChanges(false);
      toast.warning('Изменения сохранены в браузере. Для сохранения в файлы нажмите «Скачать файлы» и замените их в проекте.');
      return false;
    }
  };

  const resetChanges = () => {
    localStorage.removeItem('tuzdyq_menuItems');
    localStorage.removeItem('tuzdyq_dishImages');
    localStorage.removeItem('tuzdyq_categories');
    localStorage.removeItem('tuzdyq_menuItems_draft');
    localStorage.removeItem('tuzdyq_dishImages_draft');
    localStorage.removeItem('tuzdyq_categories_draft');
    
    setMenuItems(initialMenuItems);
    setDishImages(initialDishImages);
    setCategories(initialCategories);
    setHasUnsavedChanges(false);
    toast.info('Сброшено к исходному состоянию');
  };

  const exportFiles = () => {
    const downloadFile = (filename: string, content: string) => {
      const blob = new Blob([content], { type: 'text/typescript;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };

    const menuContent = `import type { Lang } from './translations';\n\nexport interface MenuItem {\n  id: string;\n  name: Record<Lang, string>;\n  description?: Record<Lang, string>;\n  price: number;\n  category: string;\n}\n\nexport const menuItems: MenuItem[] = ${JSON.stringify(menuItems, null, 2)};\n`;
    const imagesContent = `// Auto-generated dish image map. Files live in /public/menu-images/\nexport const dishImages: Record<string, string> = ${JSON.stringify(dishImages, null, 2)};\n`;
    
    // Read and parse ui to keep it intact, fallback is safe
    const uiPart = `export const ui: Record<string, Record<Lang, string>> = {\n  workingHours: { ru: 'Ежедневно 09:00–02:00', kz: 'Күнделікті 09:00–02:00', en: 'Daily 09:00–02:00' },\n  address: { ru: 'Алматы, Ғажайып 5/5', kz: 'Алматы, Ғажайып 5/5', en: 'Almaty, Gazhayip 5/5' },\n  address2: { ru: 'Филиал 2 — ТЦ', kz: 'Филиал 2 — СО', en: 'Branch 2 — Mall' },\n  cart: { ru: 'Корзина', kz: 'Себет', en: 'Cart' },\n  total: { ru: 'Итого', kz: 'Барлығы', en: 'Total' },\n  sendWhatsApp: { ru: 'Отправить в WhatsApp', kz: 'WhatsApp-қа жіберу', en: 'Send via WhatsApp' },\n  emptyCart: { ru: 'Корзина пуста', kz: 'Себет бос', en: 'Cart is empty' },\n  currency: { ru: '₸', kz: '₸', en: '₸' },\n  addToCart: { ru: 'Добавить', kz: 'Қосу', en: 'Add' },\n  orderMessage: { ru: 'Здравствуйте! Хочу сделать заказ:', kz: 'Сәлеметсіз бе! Тапсырыс бергім келеді:', en: 'Hello! I would like to order:' },\n  persons: { ru: 'персон', kz: 'адам', en: 'persons' },\n  breakfast: { ru: 'Подача 09:00–12:00', kz: 'Берілуі 09:00–12:00', en: 'Served 09:00–12:00' },\n  scanMenu: { ru: 'Отсканируйте QR-код для просмотра меню', kz: 'Мәзірді көру үшін QR-кодты сканерлеңіз', en: 'Scan QR code to view menu' },\n  clear: { ru: 'Очистить', kz: 'Тазалау', en: 'Clear' },\n};`;
    const translationsContent = `export type Lang = 'ru' | 'kz' | 'en';\n\n${uiPart}\n\nexport const categories: Record<string, Record<Lang, string>> = ${JSON.stringify(categories, null, 2)};\n`;

    downloadFile('menuItems.ts', menuContent);
    downloadFile('dishImages.ts', imagesContent);
    downloadFile('translations.ts', translationsContent);
    toast.success('Файлы скачаны! Поместите их в папку src/data/');
  };

  return (
    <MenuContext.Provider value={{
      menuItems,
      dishImages,
      categories,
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
    }}>
      {children}
    </MenuContext.Provider>
  );
};

export const useMenu = () => {
  const context = useContext(MenuContext);
  if (!context) throw new Error('useMenu must be used within a MenuProvider');
  return context;
};
