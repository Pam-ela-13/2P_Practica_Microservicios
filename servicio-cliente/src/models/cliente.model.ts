import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database';

export const Cliente = sequelize.define("Cliente", {
    codigo: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
    },
    nombre: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    correo: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
    },
},
    {
        tableName: "cliente",
        timestamps: false,
    });
