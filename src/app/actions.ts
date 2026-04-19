'use server';

import { prisma } from '@/lib/prisma';
import { calculatePeriod, formatDateTime } from '@/utils/appointment-utils';
import { revalidatePath } from 'next/cache';
import z from 'zod';

const appointmentsSchema = z.object({
  tutorName: z.string().min(3, 'O nome do tutor é obrigatório'),
  petName: z.string().min(3, 'O nome do pet é obrigatório'),
  phone: z.string().min(11, 'O telefone é obrigatório'),
  description: z.string().min(3, 'O descrição é obrigatório'),
  scheduleAt: z.date(),
});

type AppointmentData = z.infer<typeof appointmentsSchema>;

export async function createAppointment(data: AppointmentData) {
  try {
    const parsedData = appointmentsSchema.parse(data);
    const { scheduleAt } = parsedData;
    const hour = parseInt(formatDateTime(scheduleAt));

    const { isMorning, isAfternoon, isEvening } = calculatePeriod(hour);

    if (!isMorning && !isAfternoon && !isEvening) {
      return {
        error: 'Agendamentos apenas entre 9h e 12h, 13h e 18h ou 19h e 21h',
      };
    }

    const existingApt = await prisma.appointment.findFirst({
      where: { scheduleAt },
    });

    if (existingApt) {
      return {
        error: 'Horário reservado',
      };
    }

    await prisma.appointment.create({ data: { ...parsedData } });

    revalidatePath('/');
  } catch (error) {
    console.log(error);
    return {
      error: 'Erro ao criar o agendamento',
    };
  }
}

export async function updateAppointment(id: string, data: AppointmentData) {
  try {
    const parsedData = appointmentsSchema.parse(data);
    const { scheduleAt } = parsedData;
    const hour = parseInt(formatDateTime(scheduleAt));

    const { isMorning, isAfternoon, isEvening } = calculatePeriod(hour);

    if (!isMorning && !isAfternoon && !isEvening) {
      return {
        error: 'Agendamentos apenas entre 9h e 12h, 13h e 18h ou 19h e 21h',
      };
    }

    const existingApt = await prisma.appointment.findFirst({
      where: { scheduleAt, id: { not: id } },
    });

    if (existingApt) {
      return {
        error: 'Horário reservado',
      };
    }

    await prisma.appointment.update({ where: { id }, data: { ...parsedData } });

    revalidatePath('/');
  } catch (error) {
    console.log(error);
    return {
      error: 'Erro ao atualizar o agendamento',
    };
  }
}

export async function deleteAppointment(id: string) {
  try {
    await prisma.appointment.delete({ where: { id } });
    revalidatePath('/');
  } catch (error) {
    console.log(error);
    return {
      error: 'Erro ao remover agendamento. Tente novamente.',
    };
  }
}
