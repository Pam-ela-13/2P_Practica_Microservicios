import {Cliente} from '../models/cliente.model';

export const obtenerClientes = async() => {
    return Cliente.findAll();
}
export const obtenerClienteId = async (id: number) =>{
    const cliente = await Cliente.findByPk(id);
    if(!cliente){
        throw Error('Cliente no encontrado');
    }
    return cliente;
}
//ORM SIQUALIZE PARA NO PONER SENTENCIAS SQL
//FUNCION FLECHA 
export const crearCliente = async (data: any) => {
    validarDatos(data);
    validarCorreo(data.correo);
    validarNombre(data.nombre);
    const existente = await Cliente.findOne({ where: { correo: data.correo.trim().toLowerCase() } });
    if (existente) {
        throw Error('El correo ya está registrado');
    }
    data.correo = data.correo.trim().toLowerCase();
    return await Cliente.create(data);
}
//
export const actualizarCliente = async (id: number, data: any) => {
    const cliente = await Cliente.findByPk(id);
    if(!cliente){
        throw Error('Cliente no encontrado');
    }
    if (data.nombre !== undefined) {
        validarNombre(data.nombre);
    }
    if (data.correo !== undefined) {
        validarCorreo(data.correo);
        const correo = data.correo.trim().toLowerCase();
        const existente = await Cliente.findOne({ where: { correo } });
        if (existente && existente.get('codigo') !== id) {
            throw Error('El correo ya está registrado');
        }
        data.correo = correo;
    }
    await cliente.update(data);
    return cliente
}
//
export const eliminarCliente = async (id: number) => {
    const cliente = await Cliente.findByPk(id);
    if(!cliente){
        throw Error('Cliente no encontrado');
    }
    await cliente.destroy();
    return {mensaje: 'Cliente eliminado correctamente'};
}

//validación que los datos existan codigo modular 

export const validarDatos = (data: any) => {
    if (!data || typeof data !== 'object' || Array.isArray(data) || Object.keys(data).length === 0) {
        throw Error('Datos incorrectos');
    }
};

export const validarNombre = (nombre: string) => {
    if (typeof nombre !== 'string' || !nombre.trim()) {
        throw Error('El nombre es obligatorio');
    }
};

export const validarCorreo = (correo: string) => {
    if (typeof correo !== 'string'
        || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
        throw Error('El correo no tiene un formato válido');
    }
};
