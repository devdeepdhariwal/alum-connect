import mongoose from 'mongoose';

// Model registry to handle hot reloads and discriminators
const modelRegistry = {
  models: {},
  discriminators: {},
  
  // Clear all models (useful for development hot reloads)
  clearModels() {
    if (process.env.NODE_ENV === 'development') {
      // Clear mongoose models
      Object.keys(mongoose.models).forEach(modelName => {
        delete mongoose.models[modelName];
      });
      
      // Clear connection models
      if (mongoose.connection && mongoose.connection.models) {
        Object.keys(mongoose.connection.models).forEach(modelName => {
          delete mongoose.connection.models[modelName];
        });
      }
      
      // Clear discriminators from base models
      Object.keys(mongoose.models).forEach(modelName => {
        const model = mongoose.models[modelName];
        if (model && model.discriminators) {
          Object.keys(model.discriminators).forEach(discriminatorName => {
            delete model.discriminators[discriminatorName];
          });
        }
      });
      
      this.models = {};
      this.discriminators = {};
      
      console.log('🔄 Model registry cleared (development mode)');
    }
  },
  
  // Get or create base model
  getModel(name, schema) {
    // Check if model already exists in mongoose
    if (mongoose.models[name]) {
      console.log(`✅ Model '${name}' already exists, returning existing`);
      this.models[name] = mongoose.models[name];
      return mongoose.models[name];
    }
    
    // Check our registry
    if (this.models[name]) {
      console.log(`✅ Model '${name}' found in registry`);
      return this.models[name];
    }
    
    try {
      // Create new model
      const model = mongoose.model(name, schema);
      this.models[name] = model;
      console.log(`✨ Created new base model: ${name}`);
      return model;
    } catch (error) {
      console.error(`❌ Error creating model ${name}:`, error.message);
      
      // If model exists, return it
      if (error.message.includes('already exists') || error.message.includes('Cannot overwrite')) {
        const existingModel = mongoose.models[name];
        this.models[name] = existingModel;
        return existingModel;
      }
      
      throw error;
    }
  },
  
  // Get or create discriminator
  getDiscriminator(baseModelName, discriminatorKey, schema) {
    const discriminatorFullKey = `${baseModelName}:${discriminatorKey}`;
    
    // Check if discriminator already exists in mongoose
    if (mongoose.models[discriminatorKey]) {
      console.log(`✅ Discriminator '${discriminatorKey}' already exists`);
      this.discriminators[discriminatorFullKey] = mongoose.models[discriminatorKey];
      return mongoose.models[discriminatorKey];
    }
    
    // Check our registry
    if (this.discriminators[discriminatorFullKey]) {
      console.log(`✅ Discriminator '${discriminatorKey}' found in registry`);
      return this.discriminators[discriminatorFullKey];
    }
    
    try {
      // Get or create base model first
      const baseModel = this.getModel(baseModelName, null) || mongoose.models[baseModelName];
      
      if (!baseModel) {
        throw new Error(`Base model '${baseModelName}' not found. Create it first.`);
      }
      
      // Check if discriminator already registered on base model
      if (baseModel.discriminators && baseModel.discriminators[discriminatorKey]) {
        console.log(`✅ Discriminator '${discriminatorKey}' already registered on base model`);
        const existingDiscriminator = baseModel.discriminators[discriminatorKey];
        this.discriminators[discriminatorFullKey] = existingDiscriminator;
        return existingDiscriminator;
      }
      
      // Create new discriminator
      const discriminator = baseModel.discriminator(discriminatorKey, schema);
      this.discriminators[discriminatorFullKey] = discriminator;
      console.log(`✨ Created new discriminator: ${discriminatorKey} on ${baseModelName}`);
      return discriminator;
      
    } catch (error) {
      console.error(`❌ Error creating discriminator ${discriminatorKey}:`, error.message);
      
      // If discriminator exists, return it
      if (error.message.includes('already exists') || error.message.includes('already been registered')) {
        const existingDiscriminator = mongoose.models[discriminatorKey];
        if (existingDiscriminator) {
          this.discriminators[discriminatorFullKey] = existingDiscriminator;
          return existingDiscriminator;
        }
      }
      
      throw error;
    }
  },
  
  // Helper to check if model exists
  hasModel(name) {
    return !!(this.models[name] || mongoose.models[name]);
  },
  
  // Helper to check if discriminator exists
  hasDiscriminator(baseModelName, discriminatorKey) {
    const fullKey = `${baseModelName}:${discriminatorKey}`;
    return !!(this.discriminators[fullKey] || mongoose.models[discriminatorKey]);
  },
  
  // Get all registered models
  getAllModels() {
    return {
      baseModels: Object.keys(this.models),
      discriminators: Object.keys(this.discriminators),
      mongoose: Object.keys(mongoose.models)
    };
  }
};

// Clear models in development on initial load
if (process.env.NODE_ENV === 'development') {
  modelRegistry.clearModels();
}

export default modelRegistry;
