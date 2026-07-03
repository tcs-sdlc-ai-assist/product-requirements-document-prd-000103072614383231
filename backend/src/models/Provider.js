import mongoose from 'mongoose';

const providerSchema = new mongoose.Schema(
  {
    providerId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    npi: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
    },
    specialty: {
      type: String,
    },
    contractDetails: {
      type: mongoose.Schema.Types.Mixed,
    },
    networkTier: {
      type: String,
      required: true,
      enum: ['in-network', 'out-of-network'],
      index: true,
    },
    csnpAffiliations: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

const Provider = mongoose.model('Provider', providerSchema);

export default Provider;
