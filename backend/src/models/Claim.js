import mongoose from 'mongoose';

const claimSchema = new mongoose.Schema(
  {
    claimId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    memberId: {
      type: String,
      required: true,
      index: true,
    },
    enrollmentId: {
      type: String,
      index: true,
    },
    status: {
      type: String,
      required: true,
      enum: ['submitted', 'adjudicated', 'denied'],
      default: 'submitted',
      index: true,
    },
    serviceDate: {
      type: Date,
    },
    amount: {
      type: Number,
    },
    serviceType: {
      type: String,
    },
    diagnosisCodes: {
      type: [String],
      default: [],
    },
    procedureCodes: {
      type: [String],
      default: [],
    },
    adjudicationResult: {
      type: mongoose.Schema.Types.Mixed,
    },
    priorAuthId: {
      type: String,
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

claimSchema.index({ memberId: 1, status: 1 });

const Claim = mongoose.model('Claim', claimSchema);

export default Claim;
