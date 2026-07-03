import mongoose from 'mongoose';

const referralSchema = new mongoose.Schema(
  {
    referralId: {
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
    fromProviderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Provider',
    },
    toProviderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Provider',
    },
    reason: {
      type: String,
    },
    status: {
      type: String,
      required: true,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        if (ret.fromProviderId) {
          ret.fromProviderId = ret.fromProviderId.toString();
        }
        if (ret.toProviderId) {
          ret.toProviderId = ret.toProviderId.toString();
        }
        return ret;
      },
    },
  }
);

const Referral = mongoose.model('Referral', referralSchema);

export default Referral;
