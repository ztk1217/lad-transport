import * as csv from 'csv-parse';

export class FileService {
  isValidFile(file: Express.Multer.File): boolean {
    const allowedMimeTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'text/csv',
      'application/csv'
    ];
    
    const allowedExtensions = ['.xlsx', '.xls', '.csv'];
    const extension = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
    
    return allowedMimeTypes.includes(file.mimetype) || allowedExtensions.includes(extension);
  }

  async parseCSVFile(buffer: Buffer, type: string): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const results: any[] = [];
      
      const parser = csv.parse({
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });

      parser.on('data', (data) => {
        const normalizedData = this.normalizeDataByType(data, type);
        results.push(normalizedData);
      });

      parser.on('error', (error) => {
        reject(error);
      });

      parser.on('end', () => {
        resolve(results);
      });

      parser.write(buffer);
      parser.end();
    });
  }

  private normalizeDataByType(data: any, type: string): any {
    switch (type) {
      case 'customers':
        return {
          name: data.name || data.nome || data.cliente,
          document: data.document || data.documento || data.cpf_cnpj,
          email: data.email || data.e_mail,
          phone: data.phone || data.telefone || data.fone,
          address: data.address || data.endereco,
          city: data.city || data.cidade,
          state: data.state || data.estado || data.uf,
          zipCode: data.zipCode || data.cep || data.zip_code,
        };
      
      case 'drivers':
        return {
          name: data.name || data.nome || data.motorista,
          document: data.document || data.documento || data.cpf,
          licenseNumber: data.licenseNumber || data.cnh || data.license_number,
          licenseCategory: data.licenseCategory || data.categoria_cnh || data.license_category,
          phone: data.phone || data.telefone || data.fone,
          email: data.email || data.e_mail,
          address: data.address || data.endereco,
          city: data.city || data.cidade,
          state: data.state || data.estado || data.uf,
        };
      
      case 'vehicles':
        return {
          licensePlate: data.licensePlate || data.placa || data.license_plate,
          model: data.model || data.modelo,
          brand: data.brand || data.marca,
          year: data.year ? parseInt(data.year) : (data.ano ? parseInt(data.ano) : undefined),
          capacity: data.capacity ? parseFloat(data.capacity) : (data.capacidade ? parseFloat(data.capacidade) : undefined),
          fuelType: data.fuelType || data.combustivel || data.fuel_type,
        };
      
      case 'orders':
        return {
          customerId: data.customerId ? parseInt(data.customerId) : (data.cliente_id ? parseInt(data.cliente_id) : undefined),
          driverId: data.driverId ? parseInt(data.driverId) : (data.motorista_id ? parseInt(data.motorista_id) : undefined),
          vehicleId: data.vehicleId ? parseInt(data.vehicleId) : (data.veiculo_id ? parseInt(data.veiculo_id) : undefined),
          originAddress: data.originAddress || data.origem || data.origin_address,
          originCity: data.originCity || data.cidade_origem || data.origin_city,
          originState: data.originState || data.estado_origem || data.origin_state,
          destinationAddress: data.destinationAddress || data.destino || data.destination_address,
          destinationCity: data.destinationCity || data.cidade_destino || data.destination_city,
          destinationState: data.destinationState || data.estado_destino || data.destination_state,
          distance: data.distance ? parseFloat(data.distance) : (data.distancia ? parseFloat(data.distancia) : undefined),
          value: data.value ? parseFloat(data.value) : (data.valor ? parseFloat(data.valor) : undefined),
          status: data.status || data.situacao || 'pending',
          pickupDate: data.pickupDate || data.data_coleta || data.pickup_date,
          deliveryDate: data.deliveryDate || data.data_entrega || data.delivery_date,
          notes: data.notes || data.observacoes || data.obs,
        };
      
      default:
        return data;
    }
  }
}
