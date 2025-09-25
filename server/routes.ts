import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import {
  insertCustomerSchema,
  insertDriverSchema,
  insertVehicleSchema,
  insertOrderSchema,
  insertRouteSchema,
  insertTrackingEventSchema,
  insertFreightPriceTableSchema,
  insertFreightSchema,
} from "@shared/schema";
import { ExcelService } from "./services/excelService";
import { FileService } from "./services/fileService";

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

// Helper function to get current master password
async function getMasterPassword(): Promise<string> {
  try {
    const setting = await storage.getSystemSetting('master_password');
    return setting?.value || 'admin123'; // Default fallback
  } catch (error) {
    console.error('Error fetching master password:', error);
    return 'admin123'; // Default fallback
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Dashboard KPIs
  app.get("/api/dashboard/kpis", isAuthenticated, async (req, res) => {
    try {
      const kpis = await storage.getDashboardKPIs();
      res.json(kpis);
    } catch (error) {
      console.error("Error fetching KPIs:", error);
      res.status(500).json({ message: "Failed to fetch dashboard KPIs" });
    }
  });

  // Customer routes
  app.get("/api/customers", isAuthenticated, async (req, res) => {
    try {
      const { search } = req.query;
      let customers;
      
      if (search) {
        customers = await storage.searchCustomers(search as string);
      } else {
        customers = await storage.getCustomers();
      }
      
      res.json(customers);
    } catch (error) {
      console.error("Error fetching customers:", error);
      res.status(500).json({ message: "Failed to fetch customers" });
    }
  });

  app.get("/api/customers/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const customer = await storage.getCustomer(id);
      
      if (!customer) {
        return res.status(404).json({ message: "Customer not found" });
      }
      
      res.json(customer);
    } catch (error) {
      console.error("Error fetching customer:", error);
      res.status(500).json({ message: "Failed to fetch customer" });
    }
  });

  app.post("/api/customers", isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertCustomerSchema.parse(req.body);
      const customer = await storage.createCustomer(validatedData);
      res.status(201).json(customer);
    } catch (error) {
      console.error("Error creating customer:", error);
      res.status(400).json({ message: "Invalid customer data" });
    }
  });

  app.put("/api/customers/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertCustomerSchema.partial().parse(req.body);
      const customer = await storage.updateCustomer(id, validatedData);
      res.json(customer);
    } catch (error) {
      console.error("Error updating customer:", error);
      res.status(400).json({ message: "Invalid customer data" });
    }
  });

  app.delete("/api/customers/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteCustomer(id);
      res.json({ message: "Customer deleted successfully" });
    } catch (error) {
      console.error("Error deleting customer:", error);
      res.status(500).json({ message: "Failed to delete customer" });
    }
  });

  app.delete("/api/customers/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteCustomer(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting customer:", error);
      res.status(500).json({ message: "Failed to delete customer" });
    }
  });

  // Driver routes
  app.get("/api/drivers", isAuthenticated, async (req, res) => {
    try {
      const { search } = req.query;
      let drivers;
      
      if (search) {
        drivers = await storage.searchDrivers(search as string);
      } else {
        drivers = await storage.getDrivers();
      }
      
      res.json(drivers);
    } catch (error) {
      console.error("Error fetching drivers:", error);
      res.status(500).json({ message: "Failed to fetch drivers" });
    }
  });

  app.post("/api/drivers", isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertDriverSchema.parse(req.body);
      const driver = await storage.createDriver(validatedData);
      res.status(201).json(driver);
    } catch (error: any) {
      console.error("Error creating driver:", error);
      
      // Check for duplicate document error
      if (error.code === '23505' && error.constraint === 'drivers_document_unique') {
        return res.status(400).json({ 
          message: `Já existe um motorista cadastrado com o documento ${error.detail.match(/\(([^)]+)\)/)?.[1] || 'informado'}` 
        });
      }
      
      res.status(400).json({ message: "Dados do motorista inválidos" });
    }
  });

  app.put("/api/drivers/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertDriverSchema.partial().parse(req.body);
      const driver = await storage.updateDriver(id, validatedData);
      res.json(driver);
    } catch (error) {
      console.error("Error updating driver:", error);
      res.status(400).json({ message: "Invalid driver data" });
    }
  });

  app.delete("/api/drivers/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      await storage.deleteDriver(id);
      res.json({ message: "Motorista excluído com sucesso" });
    } catch (error) {
      console.error("Error deleting driver:", error);
      res.status(500).json({ message: "Failed to delete driver" });
    }
  });

  // Vehicle routes
  app.get("/api/vehicles", isAuthenticated, async (req, res) => {
    try {
      const { search } = req.query;
      let vehicles;
      
      if (search) {
        vehicles = await storage.searchVehicles(search as string);
      } else {
        vehicles = await storage.getVehicles();
      }
      
      res.json(vehicles);
    } catch (error) {
      console.error("Error fetching vehicles:", error);
      res.status(500).json({ message: "Failed to fetch vehicles" });
    }
  });

  app.post("/api/vehicles", isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertVehicleSchema.parse(req.body);
      const vehicle = await storage.createVehicle(validatedData);
      res.status(201).json(vehicle);
    } catch (error: any) {
      console.error("Error creating vehicle:", error);
      
      // Check for duplicate license plate error
      if (error.code === '23505' && error.constraint === 'vehicles_license_plate_unique') {
        return res.status(400).json({ 
          message: `Já existe um veículo cadastrado com a placa ${error.detail.match(/\(([^)]+)\)/)?.[1] || 'informada'}` 
        });
      }
      
      res.status(400).json({ message: "Dados do veículo inválidos" });
    }
  });

  app.put("/api/vehicles/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertVehicleSchema.partial().parse(req.body);
      const vehicle = await storage.updateVehicle(id, validatedData);
      res.json(vehicle);
    } catch (error) {
      console.error("Error updating vehicle:", error);
      res.status(500).json({ message: "Failed to update vehicle" });
    }
  });

  app.delete("/api/vehicles/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { adminPassword } = req.body;
      
      const ADMIN_PASSWORD = await getMasterPassword();
      
      if (!adminPassword || adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ message: "Senha de administrador incorreta" });
      }
      
      await storage.deleteVehicle(id);
      res.json({ message: "Veículo excluído com sucesso" });
    } catch (error) {
      console.error("Error deleting vehicle:", error);
      res.status(500).json({ message: "Failed to delete vehicle" });
    }
  });

  // Order routes
  app.get("/api/orders", isAuthenticated, async (req, res) => {
    try {
      const { page = "1", limit = "50", search, status } = req.query;
      const pageNum = parseInt(page as string);
      const limitNum = parseInt(limit as string);
      const offset = (pageNum - 1) * limitNum;

      let result;
      
      if (search) {
        const orders = await storage.searchOrders(search as string);
        result = { orders, total: orders.length };
      } else if (status) {
        const orders = await storage.getOrdersByStatus(status as string);
        result = { orders, total: orders.length };
      } else {
        result = await storage.getOrders(limitNum, offset);
      }
      
      res.json(result);
    } catch (error) {
      console.error("Error fetching orders:", error);
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  app.get("/api/orders/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const order = await storage.getOrder(id);
      
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      
      res.json(order);
    } catch (error) {
      console.error("Error fetching order:", error);
      res.status(500).json({ message: "Failed to fetch order" });
    }
  });

  app.post("/api/orders", isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertOrderSchema.parse(req.body);
      const order = await storage.createOrder(validatedData);
      res.status(201).json(order);
    } catch (error) {
      console.error("Error creating order:", error);
      res.status(400).json({ message: "Invalid order data" });
    }
  });

  app.put("/api/orders/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertOrderSchema.partial().parse(req.body);
      const order = await storage.updateOrder(id, validatedData);
      res.json(order);
    } catch (error) {
      console.error("Error updating order:", error);
      res.status(400).json({ message: "Invalid order data" });
    }
  });

  // Route management routes
  app.get("/api/routes", isAuthenticated, async (req, res) => {
    try {
      const routes = await storage.getRoutes();
      res.json(routes);
    } catch (error) {
      console.error("Error fetching routes:", error);
      res.status(500).json({ message: "Failed to fetch routes" });
    }
  });

  app.post("/api/routes", isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertRouteSchema.parse(req.body);
      const route = await storage.createRoute(validatedData);
      res.status(201).json(route);
    } catch (error) {
      console.error("Error creating route:", error);
      res.status(400).json({ message: "Invalid route data" });
    }
  });

  // Tracking routes
  app.get("/api/tracking/:orderId", isAuthenticated, async (req, res) => {
    try {
      const orderId = parseInt(req.params.orderId);
      const events = await storage.getTrackingEvents(orderId);
      res.json(events);
    } catch (error) {
      console.error("Error fetching tracking events:", error);
      res.status(500).json({ message: "Failed to fetch tracking events" });
    }
  });

  app.post("/api/tracking", isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertTrackingEventSchema.parse(req.body);
      const event = await storage.createTrackingEvent(validatedData);
      res.status(201).json(event);
    } catch (error) {
      console.error("Error creating tracking event:", error);
      res.status(400).json({ message: "Invalid tracking event data" });
    }
  });

  // File import routes
  app.post("/api/import/:type", isAuthenticated, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const { type } = req.params;
      const fileService = new FileService();
      const excelService = new ExcelService();

      // Validate file type
      if (!fileService.isValidFile(req.file)) {
        return res.status(400).json({ message: "Invalid file type. Only .xlsx and .csv files are allowed." });
      }

      let data;
      let result;

      // Parse file based on type
      if (req.file.mimetype.includes('excel') || req.file.mimetype.includes('spreadsheet')) {
        data = await excelService.parseExcelFile(req.file.buffer, type);
      } else {
        data = await fileService.parseCSVFile(req.file.buffer, type);
      }

      // Import data based on type
      switch (type) {
        case 'customers':
          const validatedCustomers = data.map((item: any) => insertCustomerSchema.parse(item));
          result = await storage.createCustomersBulk(validatedCustomers);
          break;
        case 'drivers':
          const validatedDrivers = data.map((item: any) => insertDriverSchema.parse(item));
          result = await storage.createDriversBulk(validatedDrivers);
          break;
        case 'vehicles':
          const validatedVehicles = data.map((item: any) => insertVehicleSchema.parse(item));
          result = await storage.createVehiclesBulk(validatedVehicles);
          break;
        case 'orders':
          const validatedOrders = data.map((item: any) => insertOrderSchema.parse(item));
          result = await storage.createOrdersBulk(validatedOrders);
          break;
        default:
          return res.status(400).json({ message: "Invalid import type" });
      }

      res.json({
        message: `Successfully imported ${result.length} ${type}`,
        imported: result.length,
        data: result
      });
    } catch (error) {
      console.error("Error importing data:", error);
      res.status(400).json({ message: "Failed to import data. Please check your file format." });
    }
  });

  // Download template routes
  app.get("/api/templates/:type", isAuthenticated, async (req, res) => {
    try {
      const { type } = req.params;
      const excelService = new ExcelService();
      
      const buffer = await excelService.generateTemplate(type);
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${type}_template.xlsx"`);
      res.send(buffer);
    } catch (error) {
      console.error("Error generating template:", error);
      res.status(500).json({ message: "Failed to generate template" });
    }
  });

  // Export freight reports with date filtering - MUST be before general export route
  app.get("/api/export/freight-reports", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, status } = req.query;
      
      if (!startDate || !endDate) {
        return res.status(400).json({ message: "Start date and end date are required" });
      }
      
      // Get freights data with date filtering
      const freights = await storage.getFreightsByDateRange(
        startDate as string, 
        endDate as string, 
        status as string || undefined
      );
      
      const excelService = new ExcelService();
      const buffer = await excelService.exportData('freights', freights);
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="relatorio_fretes_${startDate}_${endDate}.xlsx"`);
      res.send(buffer);
    } catch (error) {
      console.error("Error exporting freight reports:", error);
      res.status(500).json({ message: "Failed to export freight reports" });
    }
  });

  // Export delivery reports (approved freights + delivered orders) - MUST be before general export route
  app.get("/api/export/delivery-reports", isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      
      if (!startDate || !endDate) {
        return res.status(400).json({ message: "Start date and end date are required" });
      }
      
      // Get approved freights
      const approvedFreights = await storage.getFreightsByDateRange(
        startDate as string, 
        endDate as string, 
        'approved'
      );
      
      // Get delivered orders
      const { orders } = await storage.getOrders(1000, 0);
      const deliveredOrders = orders.filter(order => 
        order.status === 'delivered' && 
        order.updatedAt && 
        order.updatedAt >= new Date(startDate as string) && 
        order.updatedAt <= new Date(endDate as string)
      );
      
      // Combine data for delivery report
      const deliveryData = [
        ...approvedFreights.map(freight => ({
          tipo: 'Frete',
          numero: freight.freightNumber,
          origem: freight.origin,
          destino: freight.destination,
          motorista: freight.driver?.name || 'N/A',
          veiculo: freight.vehicle?.licensePlate || 'N/A',
          valor: `R$ ${freight.totalValue}`,
          data: freight.approvedAt || freight.freightDate,
          status: 'Aprovado/Entregue'
        })),
        ...deliveredOrders.map(order => ({
          tipo: 'Pedido',
          numero: order.orderNumber,
          origem: order.originAddress || 'N/A',
          destino: order.destinationAddress || 'N/A',
          motorista: order.driver?.name || 'N/A',
          veiculo: order.vehicle?.licensePlate || 'N/A',
          valor: order.totalAmount ? `R$ ${order.totalAmount}` : 'N/A',
          data: order.updatedAt,
          status: 'Entregue'
        }))
      ];
      
      const excelService = new ExcelService();
      const buffer = await excelService.exportData('deliveries', deliveryData);
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="relatorio_entregas_${startDate}_${endDate}.xlsx"`);
      res.send(buffer);
    } catch (error) {
      console.error("Error exporting delivery reports:", error);
      res.status(500).json({ message: "Failed to export delivery reports" });
    }
  });

  // General export data routes
  app.get("/api/export/:type", isAuthenticated, async (req, res) => {
    try {
      const { type } = req.params;
      const excelService = new ExcelService();
      
      let data;
      switch (type) {
        case 'customers':
          data = await storage.getCustomers();
          break;
        case 'drivers':
          data = await storage.getDrivers();
          break;
        case 'vehicles':
          data = await storage.getVehicles();
          break;
        case 'orders':
          const { orders } = await storage.getOrders(1000, 0); // Export up to 1000 orders
          data = orders;
          break;
        case 'freights':
          const { freights } = await storage.getFreights(1000, 0); // Export up to 1000 freights
          data = freights;
          break;
        case 'expenses':
          const { expenses } = await storage.getExpenses(1000, 0); // Export up to 1000 expenses
          data = expenses;
          break;
        default:
          return res.status(400).json({ message: "Invalid export type" });
      }
      
      const buffer = await excelService.exportData(type, data);
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${type}_export.xlsx"`);
      res.send(buffer);
    } catch (error) {
      console.error("Error exporting data:", error);
      res.status(500).json({ message: "Failed to export data" });
    }
  });

  // Freight Price Tables routes
  app.get('/api/freight-price-tables', isAuthenticated, async (req, res) => {
    try {
      const tables = await storage.getFreightPriceTables();
      res.json(tables);
    } catch (error) {
      console.error("Error fetching freight price tables:", error);
      res.status(500).json({ message: "Failed to fetch freight price tables" });
    }
  });

  app.get('/api/freight-price-tables/active', isAuthenticated, async (req, res) => {
    try {
      const activeTable = await storage.getActiveFreightPriceTable();
      res.json(activeTable);
    } catch (error) {
      console.error("Error fetching active freight price table:", error);
      res.status(500).json({ message: "Failed to fetch active freight price table" });
    }
  });

  app.post('/api/freight-price-tables', isAuthenticated, async (req, res) => {
    try {
      const validatedData = insertFreightPriceTableSchema.parse(req.body);
      const table = await storage.createFreightPriceTable(validatedData);
      res.status(201).json(table);
    } catch (error) {
      console.error("Error creating freight price table:", error);
      res.status(500).json({ message: "Failed to create freight price table" });
    }
  });

  app.post('/api/freight-price-tables/:id/activate', isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.activateFreightPriceTable(id);
      res.json({ message: "Freight price table activated successfully" });
    } catch (error) {
      console.error("Error activating freight price table:", error);
      res.status(500).json({ message: "Failed to activate freight price table" });
    }
  });

  // Import freight prices from Excel
  app.post('/api/freight-price-tables/:id/import', isAuthenticated, upload.single('file'), async (req, res) => {
    try {
      const tableId = parseInt(req.params.id);
      
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      const excelService = new ExcelService();
      const fileService = new FileService();

      let pricesData: any[] = [];

      if (req.file.mimetype.includes('excel') || req.file.mimetype.includes('spreadsheet') || req.file.originalname.endsWith('.xlsx') || req.file.originalname.endsWith('.xls')) {
        pricesData = await excelService.parseFreightPricesFile(req.file.buffer);
      } else {
        return res.status(400).json({ message: "Unsupported file format. Please upload Excel files (.xlsx or .xls)" });
      }

      const prices = await storage.importFreightPrices(tableId, pricesData);
      
      res.json({
        message: `${prices.length} preços importados com sucesso`,
        imported: prices.length
      });
    } catch (error) {
      console.error("Error importing freight prices:", error);
      res.status(500).json({ message: "Failed to import freight prices: " + error });
    }
  });

  // Delete freight price table
  app.delete('/api/freight-price-tables/:id', isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { adminPassword } = req.body;
      
      const ADMIN_PASSWORD = await getMasterPassword();
      
      if (!adminPassword || adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ message: "Senha de administrador incorreta" });
      }
      
      await storage.deleteFreightPriceTable(id);
      res.json({ message: "Tabela de preços excluída com sucesso" });
    } catch (error) {
      console.error("Error deleting freight price table:", error);
      res.status(500).json({ message: "Failed to delete freight price table" });
    }
  });

  // Freight calculation
  app.post('/api/freight/calculate', isAuthenticated, async (req, res) => {
    try {
      const { kilometers, vehicleType } = req.body;
      
      if (!kilometers || !vehicleType) {
        return res.status(400).json({ message: "Kilometers and vehicle type are required" });
      }

      const calculation = await storage.calculateFreightPrice(kilometers, vehicleType);
      res.json(calculation);
    } catch (error) {
      console.error("Error calculating freight price:", error);
      res.status(500).json({ message: "Failed to calculate freight price: " + error });
    }
  });

  // Freight routes
  app.get('/api/freights', isAuthenticated, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = parseInt(req.query.offset as string) || 0;
      
      const result = await storage.getFreights(limit, offset);
      res.json(result);
    } catch (error) {
      console.error("Error fetching freights:", error);
      res.status(500).json({ message: "Failed to fetch freights" });
    }
  });

  // Get freights by date range - MUST be before :id route
  app.get('/api/freights/reports', isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, status } = req.query;
      
      console.log(`[FREIGHT REPORTS API] Received request: startDate=${startDate}, endDate=${endDate}, status=${status}`);
      
      if (!startDate || !endDate) {
        return res.status(400).json({ message: "Start date and end date are required" });
      }
      
      const freights = await storage.getFreightsByDateRange(
        startDate as string, 
        endDate as string, 
        status as string || undefined
      );
      
      console.log(`[FREIGHT REPORTS API] Returning ${freights.length} freights`);
      res.json(freights);
    } catch (error) {
      console.error("Error fetching freight reports:", error);
      res.status(500).json({ message: "Failed to fetch freight reports" });
    }
  });

  // Get freight expenses
  app.get('/api/freights/:id/expenses', isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid freight ID" });
      }
      
      const expenses = await storage.getFreightExpenses(id);
      res.json(expenses);
    } catch (error) {
      console.error("Error fetching freight expenses:", error);
      res.status(500).json({ message: "Failed to fetch freight expenses" });
    }
  });

  app.get('/api/freights/:id', isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      // Validate that id is a valid number
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid freight ID" });
      }
      
      const freight = await storage.getFreight(id);
      
      if (!freight) {
        return res.status(404).json({ message: "Freight not found" });
      }
      
      res.json(freight);
    } catch (error) {
      console.error("Error fetching freight:", error);
      res.status(500).json({ message: "Failed to fetch freight" });
    }
  });

  app.post('/api/freights', isAuthenticated, async (req, res) => {
    try {
      console.log('[BACKEND] Recebendo dados para criar frete:', req.body);
      
      // Extract expenses from request body
      const { expenses, ...freightData } = req.body;
      
      const validatedData = insertFreightSchema.parse(freightData);
      console.log('[BACKEND] Dados validados:', validatedData);
      
      const freight = await storage.createFreight(validatedData);
      console.log('[BACKEND] Frete criado:', freight);
      
      // Process expenses if provided
      if (expenses && typeof expenses === 'object') {
        console.log('[BACKEND] Processando despesas:', expenses);
        
        // Create expense entries for each non-zero expense
        const expenseEntries = [];
        if (expenses.fuel > 0) expenseEntries.push({ 
          freightId: freight.id, 
          expenseType: 'combustivel', 
          description: 'Combustível', 
          amount: expenses.fuel.toString(),
          expenseDate: freight.freightDate || new Date().toISOString().split('T')[0]
        });
        if (expenses.toll > 0) expenseEntries.push({ 
          freightId: freight.id, 
          expenseType: 'pedagio', 
          description: 'Pedágio', 
          amount: expenses.toll.toString(),
          expenseDate: freight.freightDate || new Date().toISOString().split('T')[0]
        });
        if (expenses.mechanic > 0) expenseEntries.push({ 
          freightId: freight.id, 
          expenseType: 'mecanico', 
          description: 'Mecânico', 
          amount: expenses.mechanic.toString(),
          expenseDate: freight.freightDate || new Date().toISOString().split('T')[0]
        });
        if (expenses.transportation > 0) expenseEntries.push({ 
          freightId: freight.id, 
          expenseType: 'transportadora', 
          description: 'Transporte', 
          amount: expenses.transportation.toString(),
          expenseDate: freight.freightDate || new Date().toISOString().split('T')[0]
        });
        if (expenses.tire_shop > 0) expenseEntries.push({ 
          freightId: freight.id, 
          expenseType: 'borracharia', 
          description: 'Borracharia', 
          amount: expenses.tire_shop.toString(),
          expenseDate: freight.freightDate || new Date().toISOString().split('T')[0]
        });
        if (expenses.car_wash > 0) expenseEntries.push({ 
          freightId: freight.id, 
          expenseType: 'lavajato', 
          description: 'Lava Jato', 
          amount: expenses.car_wash.toString(),
          expenseDate: freight.freightDate || new Date().toISOString().split('T')[0]
        });
        if (expenses.others > 0) expenseEntries.push({ 
          freightId: freight.id, 
          expenseType: 'outros', 
          description: 'Outras Despesas', 
          amount: expenses.others.toString(),
          expenseDate: freight.freightDate || new Date().toISOString().split('T')[0]
        });
        
        // Save expenses to database
        for (const expense of expenseEntries) {
          await storage.createFreightExpense(expense);
        }
        
        console.log('[BACKEND] Despesas salvas:', expenseEntries.length);
      }
      
      res.status(201).json(freight);
    } catch (error) {
      console.error("[BACKEND] Error creating freight:", error);
      if (error instanceof Error) {
        console.error("[BACKEND] Error message:", error.message);
        console.error("[BACKEND] Error stack:", error.stack);
      }
      res.status(500).json({ message: "Failed to create freight", error: error instanceof Error ? error.message : "Unknown error" });
    }
  });

  app.patch('/api/freights/:id', isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const validatedData = insertFreightSchema.partial().parse(req.body);
      const freight = await storage.updateFreight(id, validatedData);
      res.json(freight);
    } catch (error) {
      console.error("Error updating freight:", error);
      res.status(500).json({ message: "Failed to update freight" });
    }
  });

  app.put('/api/freights/:id', isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      console.log(`[BACKEND] Updating freight ${id} with data:`, req.body);
      const validatedData = insertFreightSchema.partial().parse(req.body);
      const freight = await storage.updateFreight(id, validatedData);
      console.log(`[BACKEND] Freight ${id} updated successfully:`, freight);
      res.json(freight);
    } catch (error) {
      console.error("Error updating freight:", error);
      res.status(500).json({ message: "Failed to update freight" });
    }
  });

  app.delete('/api/freights/:id', isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { adminPassword } = req.body;
      
      // Check admin password (use environment variable or hardcoded for now)
      const ADMIN_PASSWORD = await getMasterPassword();
      
      if (!adminPassword || adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ message: "Senha de administrador incorreta" });
      }
      
      await storage.deleteFreight(id);
      res.json({ message: "Freight deleted successfully" });
    } catch (error) {
      console.error("Error deleting freight:", error);
      res.status(500).json({ message: "Failed to delete freight" });
    }
  });

  // Approve freight
  app.patch('/api/freights/:id/approve', isAuthenticated, async (req, res) => {
    try {
      const { adminPassword } = req.body;
      
      const ADMIN_PASSWORD = await getMasterPassword();
      
      if (!adminPassword || adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ message: "Senha de administrador incorreta" });
      }
      
      const id = parseInt(req.params.id);
      const userId = (req.user as any)?.claims?.sub;
      const freight = await storage.approveFreight(id, userId);
      res.json(freight);
    } catch (error) {
      console.error("Error approving freight:", error);
      res.status(500).json({ message: "Failed to approve freight" });
    }
  });

  // Reject freight
  app.patch('/api/freights/:id/reject', isAuthenticated, async (req, res) => {
    try {
      const { adminPassword } = req.body;
      
      const ADMIN_PASSWORD = await getMasterPassword();
      
      if (!adminPassword || adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ message: "Senha de administrador incorreta" });
      }
      
      const id = parseInt(req.params.id);
      const userId = (req.user as any)?.claims?.sub;
      const freight = await storage.rejectFreight(id, userId);
      res.json(freight);
    } catch (error) {
      console.error("Error rejecting freight:", error);
      res.status(500).json({ message: "Failed to reject freight" });
    }
  });

  // Get freights by status
  app.get('/api/freights/status/:status', isAuthenticated, async (req, res) => {
    try {
      const status = req.params.status;
      const freights = await storage.getFreightsByStatus(status);
      res.json(freights);
    } catch (error) {
      console.error("Error fetching freights by status:", error);
      res.status(500).json({ message: "Failed to fetch freights by status" });
    }
  });



  // Suppliers routes
  app.get('/api/suppliers', isAuthenticated, async (req, res) => {
    try {
      const suppliers = await storage.getSuppliers();
      res.json(suppliers);
    } catch (error) {
      console.error('Error fetching suppliers:', error);
      res.status(500).json({ message: 'Failed to fetch suppliers' });
    }
  });

  app.post('/api/suppliers', isAuthenticated, async (req, res) => {
    try {
      const supplier = await storage.createSupplier(req.body);
      res.json(supplier);
    } catch (error) {
      console.error('Error creating supplier:', error);
      res.status(500).json({ message: 'Failed to create supplier' });
    }
  });

  // Expenses routes
  app.get('/api/expenses', isAuthenticated, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = parseInt(req.query.offset as string) || 0;
      const search = req.query.search as string;
      const category = req.query.category as string;
      const status = req.query.status as string;
      
      const expenses = await storage.getExpenses(limit, offset, {
        search,
        category,
        status,
      });
      res.json(expenses);
    } catch (error) {
      console.error('Error fetching expenses:', error);
      res.status(500).json({ message: 'Failed to fetch expenses' });
    }
  });

  app.post('/api/expenses', isAuthenticated, async (req, res) => {
    try {
      // Clean up empty date fields
      const expenseData = {
        ...req.body,
        paymentDate: req.body.paymentDate && req.body.paymentDate.trim() !== '' ? req.body.paymentDate : null,
      };
      
      const expense = await storage.createExpense(expenseData);
      res.json(expense);
    } catch (error) {
      console.error('Error creating expense:', error);
      res.status(500).json({ message: 'Failed to create expense' });
    }
  });

  app.patch('/api/expenses/:id/approve', isAuthenticated, async (req, res) => {
    try {
      const expenseId = parseInt(req.params.id);
      const { adminPassword } = req.body;
      
      const ADMIN_PASSWORD = await getMasterPassword();
      
      if (!adminPassword || adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ message: "Senha de administrador incorreta" });
      }
      
      const expense = await storage.approveExpense(expenseId);
      res.json(expense);
    } catch (error) {
      console.error('Error approving expense:', error);
      res.status(500).json({ message: 'Failed to approve expense' });
    }
  });

  app.patch('/api/expenses/:id/reject', isAuthenticated, async (req, res) => {
    try {
      const expenseId = parseInt(req.params.id);
      const { adminPassword } = req.body;
      
      const ADMIN_PASSWORD = await getMasterPassword();
      
      if (!adminPassword || adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ message: "Senha de administrador incorreta" });
      }
      
      const expense = await storage.rejectExpense(expenseId);
      res.json(expense);
    } catch (error) {
      console.error('Error rejecting expense:', error);
      res.status(500).json({ message: 'Failed to reject expense' });
    }
  });

  app.delete('/api/expenses/:id', isAuthenticated, async (req, res) => {
    try {
      const expenseId = parseInt(req.params.id);
      const { adminPassword } = req.body;
      
      const ADMIN_PASSWORD = await getMasterPassword();
      
      if (!adminPassword || adminPassword !== ADMIN_PASSWORD) {
        return res.status(403).json({ message: "Senha de administrador incorreta" });
      }
      
      await storage.deleteExpense(expenseId);
      res.json({ message: "Expense deleted successfully" });
    } catch (error) {
      console.error('Error deleting expense:', error);
      res.status(500).json({ message: 'Failed to delete expense' });
    }
  });

  // Financial data endpoint for dashboard chart
  app.get('/api/dashboard/financial-data', isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate, isCustomRange, period = '6' } = req.query;
      
      console.log('[FINANCIAL API] Request params:', { startDate, endDate, isCustomRange, period });
      
      let financialData;
      if (startDate && endDate && isCustomRange === 'true') {
        console.log('[FINANCIAL API] Using custom date range:', startDate, 'to', endDate);
        // Custom date range
        financialData = await storage.getFinancialDataByDateRange(
          startDate as string, 
          endDate as string
        );
      } else {
        console.log('[FINANCIAL API] Using default period:', period, 'months');
        // Default period in months
        const months = parseInt(period as string);
        financialData = await storage.getFinancialDataByMonths(months);
      }
      
      console.log('[FINANCIAL API] Returning data:', financialData?.length, 'items');
      res.json(financialData);
    } catch (error) {
      console.error('Error fetching financial data:', error);
      res.status(500).json({ message: 'Failed to fetch financial data' });
    }
  });

  // Admin middleware for authentication
  const adminAuth = (req: any, res: any, next: any) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (token === 'admin-token-123') {
      next();
    } else {
      res.status(401).json({ message: 'Acesso negado' });
    }
  };

  // Admin routes for user management
  app.post('/api/admin/login', async (req, res) => {
    try {
      const { username, password } = req.body;
      
      // Check built-in admin first
      const masterPassword = await getMasterPassword();
      if (username === 'admin' && password === masterPassword) {
        res.json({ 
          token: 'admin-token-123',
          user: { username: 'admin', role: 'super_admin' }
        });
        return;
      }
      
      // Check created admin users
      const user = await storage.getAdminUserByUsername(username);
      if (user && user.password === password && user.isActive === 'true') {
        res.json({ 
          token: 'admin-token-123',
          user: { username: user.username, role: user.role }
        });
      } else {
        res.status(401).json({ message: 'Credenciais inválidas' });
      }
    } catch (error) {
      console.error('Error in admin login:', error);
      res.status(500).json({ message: 'Erro interno do servidor' });
    }
  });

  app.get('/api/admin/users', adminAuth, async (req, res) => {
    try {
      const users = await storage.getAllAdminUsers();
      res.json(users);
    } catch (error) {
      console.error('Error fetching users:', error);
      res.status(500).json({ message: 'Erro ao buscar usuários' });
    }
  });

  app.post('/api/admin/users', adminAuth, async (req, res) => {
    try {
      const { username, password, role, isActive } = req.body;
      
      // Check if username already exists
      const existingUser = await storage.getAdminUserByUsername(username);
      if (existingUser) {
        return res.status(400).json({ message: 'Username já existe' });
      }
      
      const newUser = await storage.createAdminUser({
        username,
        password,
        role,
        isActive: isActive || 'true'
      });
      
      res.status(201).json(newUser);
    } catch (error) {
      console.error('Error creating user:', error);
      res.status(500).json({ message: 'Erro ao criar usuário' });
    }
  });

  app.patch('/api/admin/users/:id/toggle-status', adminAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { isActive } = req.body;
      
      const updatedUser = await storage.updateAdminUserStatus(id, isActive);
      res.json(updatedUser);
    } catch (error) {
      console.error('Error toggling user status:', error);
      res.status(500).json({ message: 'Erro ao atualizar status' });
    }
  });

  app.delete('/api/admin/users/:id', adminAuth, async (req, res) => {
    try {
      const { id } = req.params;
      
      await storage.deleteAdminUser(id);
      res.json({ message: 'Usuário removido com sucesso' });
    } catch (error) {
      console.error('Error deleting user:', error);
      res.status(500).json({ message: 'Erro ao remover usuário' });
    }
  });

  // Custom Routes CRUD
  app.get('/api/custom-routes', isAuthenticated, async (req, res) => {
    try {
      const routes = await storage.getCustomRoutes();
      res.json(routes);
    } catch (error) {
      console.error('Error fetching custom routes:', error);
      res.status(500).json({ message: 'Failed to fetch custom routes' });
    }
  });

  app.post('/api/custom-routes', isAuthenticated, async (req, res) => {
    try {
      const route = await storage.createCustomRoute(req.body);
      res.status(201).json(route);
    } catch (error) {
      console.error('Error creating custom route:', error);
      res.status(500).json({ message: 'Failed to create custom route' });
    }
  });

  // Freight Expenses CRUD
  app.get('/api/freights/:freightId/expenses', isAuthenticated, async (req, res) => {
    try {
      const expenses = await storage.getFreightExpenses(parseInt(req.params.freightId));
      res.json(expenses);
    } catch (error) {
      console.error('Error fetching freight expenses:', error);
      res.status(500).json({ message: 'Failed to fetch freight expenses' });
    }
  });

  app.post('/api/freights/:freightId/expenses', isAuthenticated, async (req, res) => {
    try {
      const expense = await storage.createFreightExpense({
        ...req.body,
        freightId: parseInt(req.params.freightId)
      });
      res.status(201).json(expense);
    } catch (error) {
      console.error('Error creating freight expense:', error);
      res.status(500).json({ message: 'Failed to create freight expense' });
    }
  });

  // PDF Reports
  app.get('/api/reports/driver-settlement/:driverId', isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate } = req.query as { startDate: string; endDate: string };
      const driverId = parseInt(req.params.driverId);
      
      const driver = await storage.getDriver(driverId);
      if (!driver) {
        return res.status(404).json({ message: 'Driver not found' });
      }

      const freights = await storage.getFreightsByDriver(driverId, startDate, endDate);
      const allExpenses: any[] = [];
      
      for (const freight of freights) {
        const expenses = await storage.getFreightExpenses(freight.id);
        allExpenses.push(...expenses);
      }

      const totalCredits = freights.reduce((sum, f) => sum + parseFloat(f.totalValue || '0'), 0);
      const totalDebits = allExpenses.reduce((sum, e) => sum + parseFloat(e.amount || '0'), 0);

      const reportData = {
        driverName: driver.name,
        period: `${startDate} até ${endDate}`,
        freights: freights.map(f => ({
          freightNumber: f.freightNumber,
          date: new Date(f.freightDate).toLocaleDateString('pt-BR'),
          route: `${f.origin} → ${f.destination}`,
          type: f.freightType === 'jbs' ? 'JBS' : 'Gado Magro',
          grossValue: parseFloat(f.totalValue || '0'),
          hasInvoice: f.hasInvoice !== false
        })),
        expenses: allExpenses.map(e => ({
          type: e.expenseType,
          description: e.description || '',
          amount: parseFloat(e.amount),
          date: new Date(e.expenseDate).toLocaleDateString('pt-BR')
        })),
        summary: {
          totalCredits,
          totalDebits,
          netValue: totalCredits - totalDebits
        }
      };

      const { PDFService } = await import('./services/pdfService.js');
      const pdfService = new PDFService();
      const pdfBuffer = await pdfService.generateDriverSettlementReport(driverId, startDate, endDate);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=acerto-motorista-${driver.name}.pdf`);
      res.send(pdfBuffer);
    } catch (error) {
      console.error('Error generating driver settlement report:', error);
      res.status(500).json({ message: 'Failed to generate report' });
    }
  });

  // Company Financial Report
  app.get('/api/reports/company-financial', isAuthenticated, async (req, res) => {
    try {
      const { startDate, endDate } = req.query as { startDate: string; endDate: string };
      
      if (!startDate || !endDate) {
        return res.status(400).json({ message: 'Start date and end date are required' });
      }

      const { PDFService } = await import('./services/pdfService.js');
      const pdfService = new PDFService();
      const pdfBuffer = await pdfService.generateCompanyFinancialReport(startDate, endDate);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=relatorio-gerencial-${startDate}-${endDate}.pdf`);
      res.send(pdfBuffer);
    } catch (error) {
      console.error('Error generating company financial report:', error);
      res.status(500).json({ message: 'Failed to generate company report' });
    }
  });

  // System settings routes
  app.get("/api/settings", isAuthenticated, async (req, res) => {
    try {
      const settings = await storage.getSystemSettings();
      res.json(settings);
    } catch (error) {
      console.error("Error fetching system settings:", error);
      res.status(500).json({ message: "Failed to fetch system settings" });
    }
  });

  app.put("/api/settings/master-password", isAuthenticated, async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "Current password and new password are required" });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ message: "New password must be at least 6 characters long" });
      }

      // Get current master password setting
      const currentSetting = await storage.getSystemSetting('master_password');
      const currentMasterPassword = currentSetting?.value || 'admin123'; // Default if not set

      // Verify current password
      if (currentPassword !== currentMasterPassword) {
        return res.status(401).json({ message: "Current password is incorrect" });
      }

      // Get user info for audit trail
      const userId = req.user?.claims?.sub || 'unknown';
      const user = await storage.getUser(userId);
      const updatedBy = user?.firstName && user?.lastName 
        ? `${user.firstName} ${user.lastName}` 
        : user?.email || 'Unknown User';

      // Update master password
      await storage.updateSystemSetting('master_password', newPassword, updatedBy);

      res.json({ message: "Master password updated successfully" });
    } catch (error) {
      console.error("Error updating master password:", error);
      res.status(500).json({ message: "Failed to update master password" });
    }
  });

  // User management routes
  app.get('/api/users', isAuthenticated, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error('Error fetching users:', error);
      res.status(500).json({ message: 'Failed to fetch users' });
    }
  });

  app.put('/api/users/role', isAuthenticated, async (req, res) => {
    try {
      const { userId, newRole, adminPassword } = req.body;

      if (!userId || !newRole || !adminPassword) {
        return res.status(400).json({ message: 'Missing required fields' });
      }

      // Check if current user is admin
      const currentUserId = req.user.claims.sub;
      const currentUser = await storage.getUser(currentUserId);
      
      if (!currentUser || !['admin', 'super_admin'].includes(currentUser.role)) {
        return res.status(403).json({ message: 'Access denied' });
      }

      // Verify admin password
      const currentMasterPassword = await getMasterPassword();
      if (adminPassword !== currentMasterPassword) {
        return res.status(400).json({ message: 'Senha master incorreta' });
      }

      // Validate role
      const validRoles = ['viewer', 'operator', 'admin', 'super_admin'];
      if (!validRoles.includes(newRole)) {
        return res.status(400).json({ message: 'Invalid role' });
      }

      // Prevent non-super-admin from granting super_admin role
      if (newRole === 'super_admin' && currentUser.role !== 'super_admin') {
        return res.status(403).json({ message: 'Only super admin can grant super admin role' });
      }

      // Update user role
      const updatedUser = await storage.updateUserRole(userId, newRole);
      if (!updatedUser) {
        return res.status(404).json({ message: 'User not found' });
      }

      res.json(updatedUser);
    } catch (error) {
      console.error('Error updating user role:', error);
      res.status(500).json({ message: 'Erro ao atualizar permissão' });
    }
  });

  app.post('/api/users', isAuthenticated, async (req, res) => {
    try {
      // Check if user is super admin
      const currentUserId = req.user.claims.sub;
      const currentUser = await storage.getUser(currentUserId);
      
      if (!currentUser || currentUser.role !== 'super_admin') {
        return res.status(403).json({ message: 'Only super admin can create users' });
      }
      
      const { email, name, role, adminPassword } = req.body;
      
      if (!email || !name || !role || !adminPassword) {
        return res.status(400).json({ message: 'Email, nome, função e senha master são obrigatórios' });
      }
      
      // Validate master password
      const masterPassword = await getMasterPassword();
      if (adminPassword !== masterPassword) {
        return res.status(400).json({ message: 'Senha master incorreta' });
      }
      
      // Check if user already exists
      const existingUsers = await storage.getAllUsers();
      if (existingUsers.find((u: any) => u.email === email)) {
        return res.status(400).json({ message: 'Usuário já existe' });
      }
      
      // Validate role
      const validRoles = ['viewer', 'operator', 'admin', 'super_admin'];
      if (!validRoles.includes(role)) {
        return res.status(400).json({ message: 'Invalid role' });
      }
      
      const newUser = await storage.upsertUser({
        id: `user-${Date.now()}`,
        email,
        firstName: name.split(' ')[0],
        lastName: name.split(' ').slice(1).join(' ') || '',
        role
      });
      
      res.status(201).json(newUser);
    } catch (error) {
      console.error('Error creating user:', error);
      res.status(500).json({ message: 'Erro ao criar usuário' });
    }
  });

  app.delete('/api/users/:id', isAuthenticated, async (req, res) => {
    try {
      // Check if user is super admin
      const currentUserId = req.user.claims.sub;
      const currentUser = await storage.getUser(currentUserId);
      
      if (!currentUser || currentUser.role !== 'super_admin') {
        return res.status(403).json({ message: 'Only super admin can delete users' });
      }
      
      const { id: targetUserId } = req.params;
      const { adminPassword } = req.body;
      
      if (!adminPassword) {
        return res.status(400).json({ message: 'Senha master é obrigatória' });
      }
      
      // Validate master password
      const masterPassword = await getMasterPassword();
      if (adminPassword !== masterPassword) {
        return res.status(400).json({ message: 'Senha master incorreta' });
      }
      
      // Prevent deleting yourself
      if (targetUserId === currentUserId) {
        return res.status(400).json({ message: 'Cannot delete your own account' });
      }
      
      // For now, we'll update the user to inactive status instead of deleting
      // since there's no deleteUser method in the storage interface
      const updatedUser = await storage.updateUserRole(targetUserId, 'inactive');
      if (!updatedUser) {
        return res.status(404).json({ message: 'Usuário não encontrado' });
      }
      res.json({ message: 'Usuário desativado com sucesso' });
    } catch (error) {
      console.error('Error deleting user:', error);
      res.status(500).json({ message: 'Erro ao remover usuário' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
