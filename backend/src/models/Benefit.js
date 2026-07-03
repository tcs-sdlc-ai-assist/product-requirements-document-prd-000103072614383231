import mongoose from 'mongoose';

const benefitSchema = new mongoose.Schema(
  {
    packageId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    conditionCode: {
      type: String,
      required: true,
      index: true,
    },
    partA: {
      type: Boolean,
      default: false,
    },
    partB: {
      type: Boolean,
      default: false,
    },
    partD: {
      type: Boolean,
      default: false,
    },
    copays: {
      officeVisit: { type: Number },
      specialist: { type: Number },
    },
    deductibles: {
      medical: { type: Number },
      drug: { type: Number },
    },
    coverageRules: {
      type: mongoose.Schema.Types.Mixed,
    },
    additionalBenefits: {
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

const Benefit = mongoose.model('Benefit', benefitSchema);

export default Benefit;
