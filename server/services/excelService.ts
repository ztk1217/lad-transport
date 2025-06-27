import * as ExcelJS from 'exceljs';

export class ExcelService {
  async parseExcelFile(buffer: Buffer, type: string): Promise<any[]> {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    
    const worksheet = workbook.getWorksheet(1);
    if (!worksheet) {
      throw new Error('No worksheet found in Excel file');
    }

    const results: any[] = [];
    const headers: string[] = [];
    
    // Get headers from first row
    const headerRow = worksheet.getRow(1);
    headerRow.eachCell((cell, colNumber) => {
      headers[colNumber] = String(cell.value).toLowerCase().trim();
    });

    // Process data rows
    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
      const row = worksheet.getRow(rowNumber);
      const rowData: any = {};
      
      row.eachCell((cell, colNumber) => {
        const header = headers[colNumber];
        if (header) {
          rowData[header] = cell.value;
        }
      });
      
      if (Object.keys(rowData).length > 0) {
        const normalizedData = this.normalizeDataByType(rowData, type);
        results.push(normalizedData);
      }
    }

    return results;
  }

  async generateTemplate(type: string): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Template');

    let headers: string[] = [];
    let sampleData: any = {};

    switch (type) {
      case 'customers':
        headers = ['nome', 'documento', 'email', 'telefone', 'endereco', 'cidade', 'estado', 'cep'];
        sampleData = {
          nome: 'Empresa ABC Ltda',
          documento: '12.345.678/0001-90',
          email: 'contato@empresaabc.com',
          telefone: '(11) 9999-9999',
          endereco: 'Rua das Flores, 123',
          cidade: 'São Paulo',
          estado: 'SP',
          cep: '01234-567'
        };
        break;
      
      case 'drivers':
        headers = ['nome', 'documento', 'cnh', 'categoria_cnh', 'telefone', 'email', 'endereco', 'cidade', 'estado'];
        sampleData = {
          nome: 'João Silva',
          documento: '123.456.789-00',
          cnh: '12345678901',
          categoria_cnh: 'D',
          telefone: '(11) 9999-9999',
          email: 'joao@email.com',
          endereco: 'Rua dos Motoristas, 456',
          cidade: 'São Paulo',
          estado: 'SP'
        };
        break;
      
      case 'vehicles':
        headers = ['placa', 'modelo', 'marca', 'ano', 'capacidade', 'combustivel'];
        sampleData = {
          placa: 'ABC-1234',
          modelo: 'Cargo',
          marca: 'Ford',
          ano: 2020,
          capacidade: 5000.00,
          combustivel: 'Diesel'
        };
        break;
      
      case 'orders':
        headers = ['cliente_id', 'motorista_id', 'veiculo_id', 'origem', 'cidade_origem', 'estado_origem', 
                 'destino', 'cidade_destino', 'estado_destino', 'distancia', 'valor', 'situacao', 
                 'data_coleta', 'data_entrega', 'observacoes'];
        sampleData = {
          cliente_id: 1,
          motorista_id: 1,
          veiculo_id: 1,
          origem: 'Rua A, 123',
          cidade_origem: 'São Paulo',
          estado_origem: 'SP',
          destino: 'Rua B, 456',
          cidade_destino: 'Rio de Janeiro',
          estado_destino: 'RJ',
          distancia: 450.5,
          valor: 2500.00,
          situacao: 'pending',
          data_coleta: '2024-12-01',
          data_entrega: '2024-12-02',
          observacoes: 'Entrega urgente'
        };
        break;
    }

    // Add headers
    worksheet.addRow(headers);
    
    // Style headers
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: '1976D2' }
    };
    headerRow.font = { color: { argb: 'FFFFFF' }, bold: true };

    // Add sample data row
    const sampleRow = headers.map(header => sampleData[header] || '');
    worksheet.addRow(sampleRow);

    // Auto-fit columns
    worksheet.columns.forEach(column => {
      column.width = 15;
    });

    // Generate buffer
    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  async exportData(type: string, data: any[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Dados');

    if (data.length === 0) {
      worksheet.addRow(['Nenhum dado encontrado']);
      const buffer = await workbook.xlsx.writeBuffer();
      return Buffer.from(buffer);
    }

    let headers: string[] = [];

    switch (type) {
      case 'customers':
        headers = ['ID', 'Nome', 'Documento', 'Email', 'Telefone', 'Cidade', 'Estado', 'Criado em'];
        data.forEach(item => {
          worksheet.addRow([
            item.id,
            item.name,
            item.document,
            item.email,
            item.phone,
            item.city,
            item.state,
            item.createdAt
          ]);
        });
        break;
      
      case 'drivers':
        headers = ['ID', 'Nome', 'Documento', 'CNH', 'Categoria', 'Telefone', 'Email', 'Cidade', 'Estado', 'Criado em'];
        data.forEach(item => {
          worksheet.addRow([
            item.id,
            item.name,
            item.document,
            item.licenseNumber,
            item.licenseCategory,
            item.phone,
            item.email,
            item.city,
            item.state,
            item.createdAt
          ]);
        });
        break;
      
      case 'vehicles':
        headers = ['ID', 'Placa', 'Modelo', 'Marca', 'Ano', 'Capacidade', 'Combustível', 'Criado em'];
        data.forEach(item => {
          worksheet.addRow([
            item.id,
            item.licensePlate,
            item.model,
            item.brand,
            item.year,
            item.capacity,
            item.fuelType,
            item.createdAt
          ]);
        });
        break;
      
      case 'orders':
        headers = ['ID', 'Número', 'Cliente', 'Motorista', 'Veículo', 'Origem', 'Destino', 'Status', 'Valor', 'Criado em'];
        data.forEach(item => {
          worksheet.addRow([
            item.id,
            item.orderNumber,
            item.customer?.name || '',
            item.driver?.name || '',
            item.vehicle?.licensePlate || '',
            `${item.originCity}, ${item.originState}`,
            `${item.destinationCity}, ${item.destinationState}`,
            item.status,
            item.value,
            item.createdAt
          ]);
        });
        break;
    }

    // Add headers
    worksheet.insertRow(1, headers);
    
    // Style headers
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: '1976D2' }
    };
    headerRow.font = { color: { argb: 'FFFFFF' }, bold: true };

    // Auto-fit columns
    worksheet.columns.forEach(column => {
      column.width = 15;
    });

    // Generate buffer
    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  private normalizeDataByType(data: any, type: string): any {
    switch (type) {
      case 'customers':
        return {
          name: data.nome || data.name || data.cliente,
          document: data.documento || data.document || data.cpf_cnpj,
          email: data.email || data.e_mail,
          phone: data.telefone || data.phone || data.fone,
          address: data.endereco || data.address,
          city: data.cidade || data.city,
          state: data.estado || data.state || data.uf,
          zipCode: data.cep || data.zipcode || data.zip_code,
        };
      
      case 'drivers':
        return {
          name: data.nome || data.name || data.motorista,
          document: data.documento || data.document || data.cpf,
          licenseNumber: data.cnh || data.licensenumber || data.license_number,
          licenseCategory: data.categoria_cnh || data.licensecategory || data.license_category,
          phone: data.telefone || data.phone || data.fone,
          email: data.email || data.e_mail,
          address: data.endereco || data.address,
          city: data.cidade || data.city,
          state: data.estado || data.state || data.uf,
        };
      
      case 'vehicles':
        return {
          licensePlate: data.placa || data.licenseplate || data.license_plate,
          model: data.modelo || data.model,
          brand: data.marca || data.brand,
          year: data.ano ? parseInt(data.ano) : (data.year ? parseInt(data.year) : undefined),
          capacity: data.capacidade ? parseFloat(data.capacidade) : (data.capacity ? parseFloat(data.capacity) : undefined),
          fuelType: data.combustivel || data.fueltype || data.fuel_type,
        };
      
      case 'orders':
        return {
          customerId: data.cliente_id ? parseInt(data.cliente_id) : (data.customerid ? parseInt(data.customerid) : undefined),
          driverId: data.motorista_id ? parseInt(data.motorista_id) : (data.driverid ? parseInt(data.driverid) : undefined),
          vehicleId: data.veiculo_id ? parseInt(data.veiculo_id) : (data.vehicleid ? parseInt(data.vehicleid) : undefined),
          originAddress: data.origem || data.originaddress || data.origin_address,
          originCity: data.cidade_origem || data.origincity || data.origin_city,
          originState: data.estado_origem || data.originstate || data.origin_state,
          destinationAddress: data.destino || data.destinationaddress || data.destination_address,
          destinationCity: data.cidade_destino || data.destinationcity || data.destination_city,
          destinationState: data.estado_destino || data.destinationstate || data.destination_state,
          distance: data.distancia ? parseFloat(data.distancia) : (data.distance ? parseFloat(data.distance) : undefined),
          value: data.valor ? parseFloat(data.valor) : (data.value ? parseFloat(data.value) : undefined),
          status: data.situacao || data.status || 'pending',
          pickupDate: data.data_coleta || data.pickupdate || data.pickup_date,
          deliveryDate: data.data_entrega || data.deliverydate || data.delivery_date,
          notes: data.observacoes || data.notes || data.obs,
        };
      
      default:
        return data;
    }
  }

  async parseFreightPricesFile(buffer: Buffer): Promise<any[]> {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    
    const worksheet = workbook.getWorksheet(1);
    if (!worksheet) {
      throw new Error('No worksheet found in Excel file');
    }

    const results: any[] = [];
    
    // Process data rows starting from row 2 (skipping header)
    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
      const row = worksheet.getRow(rowNumber);
      
      // Skip empty rows
      if (!row.getCell(1).value) continue;
      
      const kilometers = this.parseNumericValue(row.getCell(1).value);
      const truckPrice = this.parseNumericValue(row.getCell(2).value);
      const carreta22Price = this.parseNumericValue(row.getCell(3).value);
      const carreta27Price = this.parseNumericValue(row.getCell(4).value);
      
      if (kilometers && (truckPrice || carreta22Price || carreta27Price)) {
        results.push({
          kilometers,
          truckPrice,
          carreta22Price,
          carreta27Price,
        });
      }
    }

    return results;
  }

  private parseNumericValue(value: any): number | null {
    if (value === null || value === undefined || value === '') return null;
    
    let stringValue = String(value);
    
    // Remove currency symbols and formatting
    stringValue = stringValue
      .replace(/R\$\s*/g, '')
      .replace(/\./g, '')  // Remove thousands separator
      .replace(/,/g, '.')  // Convert decimal comma to dot
      .trim();
    
    const numericValue = parseFloat(stringValue);
    return isNaN(numericValue) ? null : numericValue;
  }
}
