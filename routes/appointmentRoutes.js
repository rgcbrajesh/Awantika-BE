import express from 'express';
import Appointment from '../models/Appointment.js';

const router = express.Router();

// POST /api/appointments - Create new appointment
router.post('/', async (req, res) => {
  try {
    const { 
      name, email, mobile, gender, timeOfDay, wayToReach, 
      date, month, year, hrs, mins, sec, address, reason 
    } = req.body;

    // Validate required fields
    if (!name || !email || !mobile || !date || !month || !year || !hrs || !mins || !address || !reason) {
      return res.status(400).json({
        success: false,
        message: 'All required fields must be filled'
      });
    }

    // Create appointment date
    const appointmentDate = new Date(`${year}-${month.padStart(2, '0')}-${date.padStart(2, '0')}`);
    const appointmentTime = `${hrs.padStart(2, '0')}:${mins.padStart(2, '0')}${sec ? ':' + sec.padStart(2, '0') : ':00'}`;

    // Validate appointment date is not in the past
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (appointmentDate < today) {
      return res.status(400).json({
        success: false,
        message: 'Appointment date cannot be in the past'
      });
    }

    // Create new appointment
    const newAppointment = new Appointment({
      name,
      email,
      mobile,
      gender,
      timeOfDay,
      wayToReach,
      appointmentDate,
      appointmentTime,
      address,
      reason
    });

    // Save to database
    const savedAppointment = await newAppointment.save();

    res.status(201).json({
      success: true,
      message: 'Appointment booked successfully! We will contact you soon to confirm.',
      data: {
        id: savedAppointment._id,
        name: savedAppointment.name,
        email: savedAppointment.email,
        appointmentDate: savedAppointment.appointmentDate,
        appointmentTime: savedAppointment.appointmentTime,
        status: savedAppointment.status,
        createdAt: savedAppointment.createdAt
      }
    });

  } catch (error) {
    console.error('Appointment creation error:', error);

    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
});

// GET /api/appointments - Get all appointments (for admin)
router.get('/', async (req, res) => {
  try {
    const { status, page = 1, limit = 10, date } = req.query;
    
    const query = {};
    if (status) query.status = status;
    if (date) {
      const searchDate = new Date(date);
      const nextDay = new Date(searchDate);
      nextDay.setDate(nextDay.getDate() + 1);
      query.appointmentDate = {
        $gte: searchDate,
        $lt: nextDay
      };
    }

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: { appointmentDate: 1, appointmentTime: 1 }
    };

    const appointments = await Appointment.find(query)
      .sort(options.sort)
      .limit(options.limit * 1)
      .skip((options.page - 1) * options.limit);

    const total = await Appointment.countDocuments(query);

    res.status(200).json({
      success: true,
      data: appointments,
      pagination: {
        currentPage: options.page,
        totalPages: Math.ceil(total / options.limit),
        totalAppointments: total,
        hasNext: options.page < Math.ceil(total / options.limit),
        hasPrev: options.page > 1
      }
    });

  } catch (error) {
    console.error('Get appointments error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
});

// GET /api/appointments/:id - Get single appointment
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const appointment = await Appointment.findById(id);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    res.status(200).json({
      success: true,
      data: appointment
    });

  } catch (error) {
    console.error('Get appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
});

// PUT /api/appointments/:id/status - Update appointment status
router.put('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    if (!['pending', 'confirmed', 'completed', 'cancelled'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status value'
      });
    }

    const updateData = { status, updatedAt: Date.now() };
    if (notes) updateData.notes = notes;

    const updatedAppointment = await Appointment.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    );

    if (!updatedAppointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Appointment status updated successfully',
      data: updatedAppointment
    });

  } catch (error) {
    console.error('Update appointment status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
});

// DELETE /api/appointments/:id - Delete appointment
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deletedAppointment = await Appointment.findByIdAndDelete(id);

    if (!deletedAppointment) {
      return res.status(404).json({
        success: false,
        message: 'Appointment not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Appointment deleted successfully'
    });

  } catch (error) {
    console.error('Delete appointment error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
});

export default router;