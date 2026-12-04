package main

func seedProducts() []Product {
	return []Product{
		{
			ID: 1, SKU: "DSP-IP13-OLED", Name: "Дисплей iPhone 13 OLED",
			Brand: "Apple", Model: "iPhone 13", Category: "displays",
			Price: 12990, Stock: 12, Emoji: "📱",
			Description: "Оригинальный OLED-модуль в сборе с рамкой. Яркость и цвета как на новом устройстве, True Tone сохраняется.",
		},
		{
			ID: 2, SKU: "DSP-IP11-LCD", Name: "Дисплей iPhone 11 LCD",
			Brand: "Apple", Model: "iPhone 11", Category: "displays",
			Price: 4990, Stock: 20, Emoji: "📱",
			Description: "Качественный LCD-аналог с заводской калибровкой. Хороший бюджетный вариант для замены разбитого экрана.",
		},
		{
			ID: 3, SKU: "DSP-SA52-AMOLED", Name: "Дисплей Samsung Galaxy A52 AMOLED",
			Brand: "Samsung", Model: "Galaxy A52", Category: "displays",
			Price: 6990, Stock: 8, Emoji: "📱",
			Description: "AMOLED-матрица с корректной работой сканера отпечатков в экране.",
		},
		{
			ID: 4, SKU: "DSP-RN11-LCD", Name: "Дисплей Xiaomi Redmi Note 11",
			Brand: "Xiaomi", Model: "Redmi Note 11", Category: "displays",
			Price: 3490, Stock: 15, Emoji: "📱",
			Description: "Полный модуль с тачскрином и рамкой, 6.43 дюйма, 90 Гц.",
		},
		{
			ID: 5, SKU: "DSP-IP14PM-OLED", Name: "Дисплей iPhone 14 Pro Max OLED",
			Brand: "Apple", Model: "iPhone 14 Pro Max", Category: "displays",
			Price: 18990, Stock: 5, Emoji: "📱",
			Description: "Оригинальный модуль с поддержкой ProMotion 120 Гц и Dynamic Island.",
		},
		{
			ID: 6, SKU: "BRD-IP12-128", Name: "Материнская плата iPhone 12 128 ГБ",
			Brand: "Apple", Model: "iPhone 12", Category: "boards",
			Price: 8990, Stock: 4, Emoji: "🔧",
			Description: "Рабочая плата после диагностики, IMEI чистый, iCloud отвязан. Прошивка актуальная.",
		},
		{
			ID: 7, SKU: "BRD-S21-128", Name: "Материнская плата Samsung Galaxy S21",
			Brand: "Samsung", Model: "Galaxy S21", Category: "boards",
			Price: 7490, Stock: 3, Emoji: "🔧",
			Description: "Плата с проверенными цепями питания и рабочим модемом. Гарантия 30 дней.",
		},
		{
			ID: 8, SKU: "BRD-PX3-64", Name: "Материнская плата Xiaomi Poco X3",
			Brand: "Xiaomi", Model: "Poco X3", Category: "boards",
			Price: 4290, Stock: 6, Emoji: "🔧",
			Description: "Плата в сборе с процессором Snapdragon 732G, проверена на стенде.",
		},
		{
			ID: 9, SKU: "CN-TYPEC-IP15", Name: "Разъём зарядки USB-C iPhone 15",
			Brand: "Apple", Model: "iPhone 15", Category: "connectors",
			Price: 1290, Stock: 25, Emoji: "🔌",
			Description: "Шлейф зарядки с нижним шлейфом и микрофоном. Поддерживает быструю зарядку.",
		},
		{
			ID: 10, SKU: "CN-PWR-IP12", Name: "Шлейф кнопки включения iPhone 12",
			Brand: "Apple", Model: "iPhone 12", Category: "connectors",
			Price: 890, Stock: 18, Emoji: "🔌",
			Description: "Шлейф с кнопкой питания и датчиком приближения.",
		},
		{
			ID: 11, SKU: "CN-LGT-IPX", Name: "Разъём Lightning iPhone X",
			Brand: "Apple", Model: "iPhone X", Category: "connectors",
			Price: 990, Stock: 30, Emoji: "🔌",
			Description: "Оригинальный разъём с контактами, устойчивыми к окислению.",
		},
		{
			ID: 12, SKU: "BAT-IP13", Name: "Аккумулятор iPhone 13",
			Brand: "Apple", Model: "iPhone 13", Category: "batteries",
			Price: 2990, Stock: 22, Emoji: "🔋",
			Description: "Ёмкость 3227 мАч, реальный ток разряда. Поддержка отображения состояния батареи.",
		},
		{
			ID: 13, SKU: "BAT-SA52", Name: "Аккумулятор Samsung Galaxy A52",
			Brand: "Samsung", Model: "Galaxy A52", Category: "batteries",
			Price: 2190, Stock: 16, Emoji: "🔋",
			Description: "Ёмкость 4500 мАч, ресурс не менее 500 циклов.",
		},
		{
			ID: 14, SKU: "CAM-IP13-MAIN", Name: "Камера основная iPhone 13",
			Brand: "Apple", Model: "iPhone 13", Category: "cameras",
			Price: 5490, Stock: 7, Emoji: "📷",
			Description: "Модуль камеры 12 Мп с оптической стабилизацией. Без битых пикселей.",
		},
		{
			ID: 15, SKU: "TL-SCRW-25", Name: "Набор отвёрток 25 в 1",
			Brand: "Toolcraft", Model: "Универсальный", Category: "tools",
			Price: 1490, Stock: 40, Emoji: "🪛",
			Description: "Все биты для современных смартфонов: Pentalobe, Torx, Tri-point, Phillips.",
		},
		{
			ID: 16, SKU: "TL-SUCT-02", Name: "Присоска для разборки экрана",
			Brand: "Toolcraft", Model: "Универсальный", Category: "tools",
			Price: 590, Stock: 35, Emoji: "🪛",
			Description: "Мощная присоска с рычагом для безопасного снятия дисплейного модуля.",
		},
	}
}
